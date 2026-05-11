import {
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
  type EasyTierWsProbeStatus,
} from "@/lib/easytier-node-probe/probe-types"
import {
  buildEasyTierHandshakeFrame,
  parseEasyTierHandshakeResponse,
} from "@/lib/easytier-node-probe/handshake"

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
        this.result(rawUrl, parsed.protocol, "blocked", null, checkedAt, blockReason)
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
