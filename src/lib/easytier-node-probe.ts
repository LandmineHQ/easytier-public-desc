import crypto from "node:crypto"
import dgram from "node:dgram"
import dns from "node:dns/promises"
import net from "node:net"

import {
  EasyTierWsProbe,
  buildEasyTierHandshakeFrame,
  easyTierProbeProtocols,
  parseEasyTierHandshakeResponse,
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
} from "@/lib/easytier-ws-probe"
import { NodeEasyTierWebSocket } from "@/lib/node-easytier-websocket"

type ProbeResponse = ReturnType<typeof parseEasyTierHandshakeResponse>

const udpHeaderSize = 8
const udpPacketTypeSyn = 1
const udpPacketTypeSack = 2
const udpPacketTypeData = 3
const connectorProbeDepth = 2
const maxConnectorCandidates = 6

const defaultPorts: Partial<Record<EasyTierProbeProtocol, number>> = {
  tcp: 11010,
  udp: 11010,
  wg: 11011,
  ws: 80,
  wss: 443,
  quic: 11012,
  faketcp: 11013,
  http: 80,
  https: 443,
}

const directProbeProtocols = ["tcp", "udp", "ws", "wss"] as const
const dnsSrvProtocols = ["tcp", "udp", "wg", "quic", "ws", "wss", "faketcp"] as const

type NodeProbeOptions = {
  allowedHost?: string
  depth?: number
  timeoutMs: number
}

export function getEasyTierProbeProtocol(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = url.protocol.slice(0, -1).toLowerCase()

    return easyTierProbeProtocols.includes(protocol as EasyTierProbeProtocol)
      ? (protocol as EasyTierProbeProtocol)
      : null
  } catch {
    return null
  }
}

export function getEasyTierDefaultPort(protocol: EasyTierProbeProtocol) {
  return defaultPorts[protocol]
}

export function normalizeEasyTierProbeUrl(rawUrl: string) {
  try {
    return new URL(rawUrl).toString()
  } catch {
    return rawUrl
  }
}

export async function probeEasyTierNodeEndpoint(
  rawUrl: string,
  options: NodeProbeOptions
): Promise<EasyTierWsProbeResult> {
  const checkedAt = Date.now()
  const startedAt = performance.now()
  const protocol = getEasyTierProbeProtocol(rawUrl)

  if (!protocol) {
    return createResult(rawUrl, "tcp", "blocked", null, checkedAt, "EasyTier 协议不支持")
  }

  if (options.allowedHost && !isAllowedHost(rawUrl, options.allowedHost)) {
    return createResult(rawUrl, protocol, "blocked", null, checkedAt, "探测地址不在允许范围内")
  }

  if (protocol === "ws" || protocol === "wss") {
    return new EasyTierWsProbe({
      timeoutMs: options.timeoutMs,
      websocket: NodeEasyTierWebSocket as unknown as typeof WebSocket,
      now: () => performance.now(),
    }).probe(rawUrl, { timeoutMs: options.timeoutMs })
  }

  try {
    if (protocol === "tcp") {
      const response = await probeTcpEndpoint(rawUrl, options.timeoutMs)

      return createHandshakeResult(rawUrl, protocol, response, checkedAt, startedAt)
    }

    if (protocol === "udp") {
      const response = await probeUdpEndpoint(rawUrl, options.timeoutMs)

      return createHandshakeResult(rawUrl, protocol, response, checkedAt, startedAt)
    }

    if (protocol === "http" || protocol === "https") {
      return probeConnectorEndpoint(rawUrl, protocol, options, resolveHttpConnectorUrls)
    }

    if (protocol === "txt" || protocol === "srv" || protocol === "src") {
      return probeConnectorEndpoint(rawUrl, protocol, options, resolveDnsConnectorUrls)
    }

    return createResult(
      rawUrl,
      protocol,
      "blocked",
      null,
      checkedAt,
      `${protocol} 需要专用 ${protocol === "wg" ? "WireGuard" : protocol === "quic" ? "QUIC" : "FakeTCP"} 握手，当前 Node 探测端已识别但不伪造该底层协议`
    )
  } catch (error) {
    return createResult(
      rawUrl,
      protocol,
      "offline",
      Math.round(performance.now() - startedAt),
      checkedAt,
      error instanceof Error ? error.message : "EasyTier 探测失败"
    )
  }
}

async function probeTcpEndpoint(rawUrl: string, timeoutMs: number) {
  const url = new URL(rawUrl)
  const port = getUrlPort(url, "tcp")
  const handshakeFrame = Buffer.from(buildEasyTierHandshakeFrame())
  const tcpFrame = Buffer.alloc(4 + handshakeFrame.length)

  tcpFrame.writeUInt32LE(handshakeFrame.length, 0)
  handshakeFrame.copy(tcpFrame, 4)

  return new Promise<ProbeResponse>((resolve, reject) => {
    const socket = net.connect({ host: url.hostname, port })
    let responseBuffer = Buffer.alloc(0)
    let settled = false

    const settle = (callback: () => void) => {
      if (settled) {
        return
      }

      settled = true
      socket.destroy()
      callback()
    }

    socket.setTimeout(timeoutMs, () => {
      settle(() => reject(new Error(`TCP EasyTier HandShake 超过 ${timeoutMs}ms`)))
    })
    socket.once("connect", () => {
      socket.write(tcpFrame)
    })
    socket.on("data", (chunk) => {
      responseBuffer = Buffer.concat([responseBuffer, chunk])

      if (responseBuffer.length < 4) {
        return
      }

      const payloadLength = responseBuffer.readUInt32LE(0)

      if (responseBuffer.length < 4 + payloadLength) {
        return
      }

      const payload = responseBuffer.subarray(4, 4 + payloadLength)
      settle(() => resolve(parseEasyTierHandshakeResponse(new Uint8Array(payload))))
    })
    socket.once("error", (error: NodeJS.ErrnoException) => {
      const detail = [error.code, error.message].filter(Boolean).join(" ")

      settle(() => reject(new Error(`TCP 连接失败: ${detail || "unknown error"}`)))
    })
  })
}

async function probeUdpEndpoint(rawUrl: string, timeoutMs: number) {
  const url = new URL(rawUrl)
  const port = getUrlPort(url, "udp")
  const address = await dns.lookup(url.hostname)
  const socket = dgram.createSocket(address.family === 6 ? "udp6" : "udp4")
  const connId = crypto.randomBytes(4).readUInt32LE(0)
  const magic = crypto.randomBytes(8)
  const synPacket = createUdpPacket(connId, udpPacketTypeSyn, magic)
  const handshakePacket = createUdpPacket(
    connId,
    udpPacketTypeData,
    Buffer.from(buildEasyTierHandshakeFrame())
  )
  let phase: "sack" | "handshake" = "sack"

  return new Promise<ProbeResponse>((resolve, reject) => {
    let settled = false
    const timeoutId = setTimeout(() => {
      settle(() => reject(new Error(`UDP EasyTier HandShake 超过 ${timeoutMs}ms`)))
    }, timeoutMs)

    const settle = (callback: () => void) => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timeoutId)
      socket.close()
      callback()
    }

    socket.on("message", (message) => {
      const packet = parseUdpPacket(message)

      if (!packet || packet.connId !== connId) {
        return
      }

      if (
        phase === "sack" &&
        packet.msgType === udpPacketTypeSack &&
        packet.payload.equals(magic)
      ) {
        phase = "handshake"
        socket.send(handshakePacket, port, address.address)
        return
      }

      if (phase === "handshake" && packet.msgType === udpPacketTypeData) {
        settle(() =>
          resolve(parseEasyTierHandshakeResponse(new Uint8Array(packet.payload)))
        )
      }
    })
    socket.once("error", (error) => {
      settle(() => reject(new Error(`UDP 连接失败: ${error.message}`)))
    })
    socket.send(synPacket, port, address.address)
  })
}

async function probeConnectorEndpoint(
  rawUrl: string,
  protocol: EasyTierProbeProtocol,
  options: NodeProbeOptions,
  resolver: (
    rawUrl: string,
    protocol: EasyTierProbeProtocol,
    timeoutMs: number
  ) => Promise<string[]>
) {
  const checkedAt = Date.now()
  const startedAt = performance.now()

  if ((options.depth ?? 0) >= connectorProbeDepth) {
    return createResult(rawUrl, protocol, "blocked", null, checkedAt, "连接器递归层级过深")
  }

  const candidates = await resolver(rawUrl, protocol, options.timeoutMs)

  if (candidates.length === 0) {
    return createResult(
      rawUrl,
      protocol,
      "offline",
      Math.round(performance.now() - startedAt),
      checkedAt,
      `${protocol} 未解析到可探测的 EasyTier 地址`
    )
  }

  for (const candidate of candidates.slice(0, maxConnectorCandidates)) {
    const result = await probeEasyTierNodeEndpoint(candidate, {
      ...options,
      depth: (options.depth ?? 0) + 1,
    })

    if (result.status === "online") {
      return createResult(
        rawUrl,
        protocol,
        "online",
        Math.round(performance.now() - startedAt),
        checkedAt,
        `${protocol} 解析到 ${candidate}，${result.reason}`
      )
    }
  }

  return createResult(
    rawUrl,
    protocol,
    "offline",
    Math.round(performance.now() - startedAt),
    checkedAt,
    `${protocol} 已解析但候选地址未完成 EasyTier HandShake`
  )
}

async function resolveHttpConnectorUrls(
  rawUrl: string,
  _protocol: EasyTierProbeProtocol,
  timeoutMs: number
) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  const response = await fetch(rawUrl, {
    headers: {
      "User-Agent": "easytier-desc-probe",
      "X-Network-Name": "easytier-desc-probe",
    },
    redirect: "manual",
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeoutId)
  })

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location")

    if (!location) {
      return []
    }

    return parseRedirectConnectorUrls(rawUrl, location)
  }

  if (!response.ok) {
    return []
  }

  return parseConnectorUrls(await response.text())
}

async function resolveDnsConnectorUrls(rawUrl: string, protocol: EasyTierProbeProtocol) {
  const url = new URL(rawUrl)

  if (protocol === "txt") {
    const records = await dns.resolveTxt(url.hostname)

    return parseConnectorUrls(records.map((record) => record.join("")).join(" "))
  }

  const records = await Promise.allSettled(
    dnsSrvProtocols.map(async (srvProtocol) => {
      const srvRecords = await dns.resolveSrv(`_easytier._${srvProtocol}.${url.hostname}`)

      return srvRecords.map((record) => ({
        priority: record.priority,
        url: `${srvProtocol}://${record.name}:${record.port}/`,
        weight: record.weight,
      }))
    })
  )

  return records
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .sort((a, b) => a.priority - b.priority || b.weight - a.weight)
    .map(({ url: connectorUrl }) => connectorUrl)
}

function parseRedirectConnectorUrls(rawUrl: string, location: string) {
  const redirectUrl = new URL(location, rawUrl)

  if (redirectUrl.protocol === "http:" || redirectUrl.protocol === "https:") {
    const queryUrls = Array.from(redirectUrl.searchParams.values()).filter(isSupportedProbeUrl)

    if (queryUrls.length > 0) {
      return queryUrls
    }

    const nestedUrl = location.replace(`${redirectUrl.protocol}//`, "")

    return isSupportedProbeUrl(nestedUrl) ? [nestedUrl] : []
  }

  return isSupportedProbeUrl(redirectUrl.toString()) ? [redirectUrl.toString()] : []
}

function parseConnectorUrls(input: string) {
  return input
    .split(/\s+/)
    .map((value) => value.trim())
    .filter(isSupportedProbeUrl)
}

function isSupportedProbeUrl(rawUrl: string) {
  return directProbeProtocols.includes(
    getEasyTierProbeProtocol(rawUrl) as (typeof directProbeProtocols)[number]
  )
}

function createUdpPacket(connId: number, msgType: number, payload: Buffer) {
  const packet = Buffer.alloc(udpHeaderSize + payload.length)

  packet.writeUInt32LE(connId, 0)
  packet.writeUInt8(msgType, 4)
  packet.writeUInt8(0, 5)
  packet.writeUInt16LE(payload.length, 6)
  payload.copy(packet, udpHeaderSize)

  return packet
}

function parseUdpPacket(packet: Buffer) {
  if (packet.length < udpHeaderSize) {
    return null
  }

  const payloadLength = packet.readUInt16LE(6)

  if (payloadLength !== packet.length - udpHeaderSize) {
    return null
  }

  return {
    connId: packet.readUInt32LE(0),
    msgType: packet.readUInt8(4),
    payload: packet.subarray(udpHeaderSize),
  }
}

function getUrlPort(url: URL, protocol: EasyTierProbeProtocol) {
  const defaultPort = getEasyTierDefaultPort(protocol)

  if (!defaultPort) {
    throw new Error(`${protocol} 没有默认端口`)
  }

  return url.port ? Number(url.port) : defaultPort
}

function isAllowedHost(rawUrl: string, allowedHost: string) {
  try {
    return new URL(rawUrl).hostname === allowedHost
  } catch {
    return false
  }
}

function createHandshakeResult(
  url: string,
  protocol: EasyTierProbeProtocol,
  response: ProbeResponse,
  checkedAt: number,
  startedAt: number
): EasyTierWsProbeResult {
  if (!response.ok) {
    return createResult(
      url,
      protocol,
      "offline",
      Math.round(performance.now() - startedAt),
      checkedAt,
      response.reason
    )
  }

  const suffix = response.peerId ? `，peer ${response.peerId}` : ""

  return createResult(
    url,
    protocol,
    "online",
    Math.round(performance.now() - startedAt),
    checkedAt,
    `EasyTier HandShake 响应成功${suffix}`
  )
}

function createResult(
  url: string,
  protocol: EasyTierProbeProtocol,
  status: EasyTierWsProbeResult["status"],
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
