export const easyTierProbeProtocols = [
  "tcp",
  "udp",
  "wg",
  "ws",
  "wss",
  "quic",
  "faketcp",
  "http",
  "https",
  "txt",
  "srv",
  "src",
] as const

export type EasyTierProbeProtocol = (typeof easyTierProbeProtocols)[number]
export type EasyTierWsProbeStatus = "online" | "offline" | "blocked"

export type EasyTierWsProbeResult = {
  url: string
  protocol: EasyTierProbeProtocol
  status: EasyTierWsProbeStatus
  latencyMs: number | null
  checkedAt: number
  reason: string
}

type WebSocketConstructor = typeof WebSocket

type ProbeOptions = {
  timeoutMs?: number
}

type EasyTierWsProbeOptions = ProbeOptions & {
  websocket?: WebSocketConstructor
  now?: () => number
}

const defaultTimeoutMs = 3500
const normalCloseCode = 1000
const peerManagerHeaderSize = 16
const packetTypeHandshake = 2
const easyTierMagic = 0xd1e1a5e1
const easyTierVersion = 1
const networkSecretDigestSize = 32
const defaultProbeNetworkName = "easytier-desc-probe"

export function buildEasyTierHandshakeFrame(peerId = createEasyTierProbePeerId()) {
  const payload = encodeEasyTierHandshakePayload(peerId)
  const frame = new ArrayBuffer(peerManagerHeaderSize + payload.length)
  const view = new DataView(frame)
  const bytes = new Uint8Array(frame)

  view.setUint32(0, peerId, true)
  view.setUint32(4, 0, true)
  view.setUint8(8, packetTypeHandshake)
  view.setUint8(9, 0)
  view.setUint8(10, 1)
  view.setUint8(11, 0)
  view.setUint32(12, payload.length, true)
  bytes.set(payload, peerManagerHeaderSize)

  return frame
}

export function parseEasyTierHandshakeResponse(data: Uint8Array) {
  if (data.length < peerManagerHeaderSize) {
    return { ok: false as const, reason: "EasyTier 响应过短，缺少 PeerManagerHeader" }
  }

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const packetType = view.getUint8(8)
  const payloadLength = view.getUint32(12, true)

  if (packetType !== packetTypeHandshake) {
    return { ok: false as const, reason: `EasyTier 响应包类型不是 HandShake: ${packetType}` }
  }

  if (payloadLength !== data.length - peerManagerHeaderSize) {
    return { ok: false as const, reason: "EasyTier 响应 payload 长度不匹配" }
  }

  const payload = data.slice(peerManagerHeaderSize)
  const decoded = decodeHandshakePayload(payload)

  if (decoded.magic !== easyTierMagic) {
    return { ok: false as const, reason: "EasyTier HandShake magic 不匹配" }
  }

  if (decoded.version !== easyTierVersion) {
    return { ok: false as const, reason: "EasyTier HandShake 版本不匹配" }
  }

  if (decoded.networkSecretDigestLength !== networkSecretDigestSize) {
    return { ok: false as const, reason: "EasyTier HandShake digest 长度不匹配" }
  }

  return {
    ok: true as const,
    peerId: decoded.peerId,
    networkName: decoded.networkName,
  }
}

function encodeEasyTierHandshakePayload(peerId: number) {
  const writer = new ProtoWriter()

  writer.writeUint32(1, easyTierMagic)
  writer.writeUint32(2, peerId)
  writer.writeUint32(3, easyTierVersion)
  writer.writeString(5, defaultProbeNetworkName)
  writer.writeBytes(6, new Uint8Array(networkSecretDigestSize))

  return writer.toBytes()
}

function createEasyTierProbePeerId() {
  const randomValues = new Uint32Array(1)

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(randomValues)
  } else {
    randomValues[0] = Math.floor(Math.random() * 0xffffffff)
  }

  return randomValues[0] || 1
}

export class EasyTierWsProbe {
  private readonly timeoutMs: number
  private readonly websocket?: WebSocketConstructor
  private readonly now: () => number

  constructor(options: EasyTierWsProbeOptions = {}) {
    this.timeoutMs = options.timeoutMs ?? defaultTimeoutMs
    this.websocket = options.websocket
    this.now =
      options.now ??
      (() => (typeof performance === "undefined" ? Date.now() : performance.now()))
  }

  probeMany(urls: string[], options: ProbeOptions = {}) {
    return Promise.all(urls.map((url) => this.probe(url, options)))
  }

  probe(rawUrl: string, options: ProbeOptions = {}) {
    const checkedAt = Date.now()
    const startedAt = this.now()
    const parsed = this.parseUrl(rawUrl)

    if (!parsed.ok) {
      return Promise.resolve(
        this.result(rawUrl, "ws", "blocked", null, checkedAt, parsed.reason)
      )
    }

    const blockReason = this.getBrowserBlockReason(parsed.url)

    if (blockReason) {
      return Promise.resolve(
        this.result(
          rawUrl,
          parsed.protocol,
          "blocked",
          null,
          checkedAt,
          blockReason
        )
      )
    }

    const WebSocketImpl = this.getWebSocket()

    if (!WebSocketImpl) {
      return Promise.resolve(
        this.result(
          rawUrl,
          parsed.protocol,
          "blocked",
          null,
          checkedAt,
          "当前运行环境不支持 WebSocket 探测"
        )
      )
    }

    return new Promise<EasyTierWsProbeResult>((resolve) => {
      let socket: WebSocket | null = null
      let settled = false
      let opened = false
      let timeoutId: ReturnType<typeof setTimeout> | null = null

      const settle = (
        status: EasyTierWsProbeStatus,
        latencyMs: number | null,
        reason: string
      ) => {
        if (settled) {
          return
        }

        settled = true

        if (timeoutId) {
          clearTimeout(timeoutId)
        }

        if (socket) {
          socket.onopen = null
          socket.onmessage = null
          socket.onerror = null
          socket.onclose = null

          if (socket.readyState === WebSocketImpl.OPEN) {
            socket.close(normalCloseCode, "probe-complete")
          }
        }

        resolve(this.result(rawUrl, parsed.protocol, status, latencyMs, checkedAt, reason))
      }

      try {
        socket = new WebSocketImpl(parsed.url.toString())
      } catch {
        settle("blocked", null, "浏览器拒绝创建 WebSocket 连接")
        return
      }

      const activeSocket = socket
      activeSocket.binaryType = "arraybuffer"

      activeSocket.onopen = () => {
        opened = true

        try {
          activeSocket.send(buildEasyTierHandshakeFrame())
        } catch {
          settle("offline", Math.round(this.now() - startedAt), "EasyTier HandShake 帧发送失败")
        }
      }

      activeSocket.onmessage = (event) => {
        this.readBinaryMessage(event.data).then((data) => {
          if (settled) {
            return
          }

          const response = parseEasyTierHandshakeResponse(data)

          if (!response.ok) {
            settle("offline", Math.round(this.now() - startedAt), response.reason)
            return
          }

          const suffix = response.peerId ? `，peer ${response.peerId}` : ""
          settle("online", Math.round(this.now() - startedAt), `EasyTier HandShake 响应成功${suffix}`)
        })
      }

      activeSocket.onerror = () => {
        const reason = opened
          ? "WebSocket 错误，未收到 EasyTier HandShake 响应"
          : "WebSocket 握手失败"
        settle("offline", Math.round(this.now() - startedAt), reason)
      }

      activeSocket.onclose = (event) => {
        if (!settled) {
          const code = event.code ? `，关闭码 ${event.code}` : ""
          const reason = opened
            ? `连接在 EasyTier HandShake 响应前关闭${code}`
            : `连接在 WebSocket 握手完成前关闭${code}`
          settle("offline", Math.round(this.now() - startedAt), reason)
        }
      }

      timeoutId = setTimeout(() => {
        if (activeSocket.readyState === WebSocketImpl.CONNECTING) {
          try {
            activeSocket.close(normalCloseCode, "probe-timeout")
          } catch {
            // Some browsers reject closing a socket that has not completed its handshake.
          }
        }

        const timeoutMs = options.timeoutMs ?? this.timeoutMs
        const reason = opened
          ? `EasyTier HandShake 响应超过 ${timeoutMs}ms`
          : `WebSocket 握手超过 ${timeoutMs}ms`
        settle("offline", null, reason)
      }, options.timeoutMs ?? this.timeoutMs)
    })
  }

  private getWebSocket() {
    if (this.websocket) {
      return this.websocket
    }

    if (typeof WebSocket === "undefined") {
      return undefined
    }

    return WebSocket
  }

  private getBrowserBlockReason(url: URL) {
    if (url.protocol === "ws:" && typeof window !== "undefined" && window.location.protocol === "https:") {
      return "HTTPS 页面会阻止明文 ws:// 探测"
    }

    return null
  }

  private parseUrl(rawUrl: string):
    | { ok: true; url: URL; protocol: "ws" | "wss" }
    | { ok: false; reason: string } {
    try {
      const url = new URL(rawUrl)

      if (url.protocol !== "ws:" && url.protocol !== "wss:") {
        return { ok: false, reason: "仅支持 ws:// 或 wss:// 探测" }
      }

      return {
        ok: true,
        url,
        protocol: url.protocol === "wss:" ? "wss" : "ws",
      }
    } catch {
      return { ok: false, reason: "RPC 地址格式无效" }
    }
  }

  private async readBinaryMessage(data: MessageEvent["data"]) {
    if (data instanceof ArrayBuffer) {
      return new Uint8Array(data)
    }

    if (ArrayBuffer.isView(data)) {
      return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
    }

    if (typeof Blob !== "undefined" && data instanceof Blob) {
      return new Uint8Array(await data.arrayBuffer())
    }

    return new Uint8Array()
  }

  private result(
    url: string,
    protocol: EasyTierProbeProtocol,
    status: EasyTierWsProbeStatus,
    latencyMs: number | null,
    checkedAt: number,
    reason: string
  ): EasyTierWsProbeResult {
    return {
      url,
      protocol,
      status,
      latencyMs,
      checkedAt,
      reason,
    }
  }
}

class ProtoWriter {
  private readonly chunks: number[] = []
  private readonly textEncoder = new TextEncoder()

  writeUint32(fieldNumber: number, value: number) {
    this.writeVarint((fieldNumber << 3) | 0)
    this.writeVarint(value)
  }

  writeString(fieldNumber: number, value: string) {
    this.writeBytes(fieldNumber, this.textEncoder.encode(value))
  }

  writeBytes(fieldNumber: number, value: Uint8Array) {
    this.writeVarint((fieldNumber << 3) | 2)
    this.writeVarint(value.length)
    this.chunks.push(...value)
  }

  toBytes() {
    return Uint8Array.from(this.chunks)
  }

  private writeVarint(value: number) {
    let current = value >>> 0

    while (current > 0x7f) {
      this.chunks.push((current & 0x7f) | 0x80)
      current >>>= 7
    }

    this.chunks.push(current)
  }
}

type DecodedHandshakePayload = {
  magic?: number
  peerId?: number
  version?: number
  networkName?: string
  networkSecretDigestLength?: number
}

function decodeHandshakePayload(payload: Uint8Array) {
  const decoder = new TextDecoder()
  const decoded: DecodedHandshakePayload = {}
  let offset = 0

  while (offset < payload.length) {
    const key = readVarint(payload, offset)
    offset = key.offset

    const fieldNumber = key.value >> 3
    const wireType = key.value & 0b111

    if (wireType === 0) {
      const value = readVarint(payload, offset)
      offset = value.offset

      if (fieldNumber === 1) {
        decoded.magic = value.value
      } else if (fieldNumber === 2) {
        decoded.peerId = value.value
      } else if (fieldNumber === 3) {
        decoded.version = value.value
      }
    } else if (wireType === 2) {
      const length = readVarint(payload, offset)
      offset = length.offset

      const value = payload.slice(offset, offset + length.value)
      offset += length.value

      if (fieldNumber === 5) {
        decoded.networkName = decoder.decode(value)
      } else if (fieldNumber === 6) {
        decoded.networkSecretDigestLength = value.length
      }
    } else {
      break
    }
  }

  return decoded
}

function readVarint(bytes: Uint8Array, startOffset: number) {
  let result = 0
  let shift = 0
  let offset = startOffset

  while (offset < bytes.length) {
    const byte = bytes[offset]
    result += (byte & 0x7f) * 2 ** shift
    offset += 1

    if ((byte & 0x80) === 0) {
      return { value: result, offset }
    }

    shift += 7
  }

  return { value: result, offset }
}
