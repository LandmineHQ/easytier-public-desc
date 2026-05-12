import {
  easyTierConnectorProtocols,
  easyTierDirectProbeProtocols,
  easyTierListenerProtocols,
  easyTierProbeProtocols,
  type EasyTierConnectorProtocol,
  type EasyTierDirectProbeProtocol,
  type EasyTierListenerProtocol,
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
} from "@/lib/easytier-node-probe/probe-types"

export type ProbeResponse =
  | { ok: false; reason: string }
  | { ok: true; peerId?: number; networkName?: string }

const defaultPorts: Partial<Record<EasyTierProbeProtocol, number>> = {
  tcp: 11010,
  udp: 11010,
  wg: 11011,
  ws: 11011,
  wss: 11012,
  quic: 11012,
  faketcp: 11013,
  http: 80,
  https: 443,
}

export const connectorProbeDepth = 2
export const maxConnectorCandidates = 6
export const dnsSrvProtocols = easyTierListenerProtocols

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

export function isListenerProbeProtocol(
  protocol: EasyTierProbeProtocol
): protocol is EasyTierListenerProtocol {
  return easyTierListenerProtocols.includes(protocol as EasyTierListenerProtocol)
}

export function isConnectorProbeProtocol(
  protocol: EasyTierProbeProtocol
): protocol is EasyTierConnectorProtocol {
  return easyTierConnectorProtocols.includes(protocol as EasyTierConnectorProtocol)
}

export function isDirectProbeProtocol(
  protocol: EasyTierProbeProtocol
): protocol is EasyTierDirectProbeProtocol {
  return easyTierDirectProbeProtocols.includes(protocol as EasyTierDirectProbeProtocol)
}

export function getProbeStartReason(protocol: EasyTierProbeProtocol) {
  if (isConnectorProbeProtocol(protocol)) {
    return "正在解析 EasyTier 连接器地址"
  }

  if (!isDirectProbeProtocol(protocol)) {
    return "已识别 EasyTier listener 协议，当前探测端暂未实现底层握手"
  }

  return "正在发送 EasyTier 二进制 HandShake"
}

export function getExplicitUrlPort(rawUrl: string) {
  const authority = rawUrl
    .trim()
    .match(
      /^[a-z][a-z0-9+.-]*:\/\/(?:[^@/?#]*@)?(\[[^\]]+\]|[^:/?#]+)(?::(\d+))?(?=[/?#]|$)/i
    )

  return authority?.[2] ?? null
}

export function normalizeEasyTierProbeUrl(rawUrl: string) {
  const trimmedUrl = rawUrl.trim()

  try {
    const explicitPort = getExplicitUrlPort(trimmedUrl)

    if (explicitPort) {
      return trimmedUrl
    }

    const url = new URL(trimmedUrl)
    const protocol = getEasyTierProbeProtocol(trimmedUrl)
    const defaultPort = protocol ? getEasyTierDefaultPort(protocol) : undefined

    if (defaultPort && !url.port) {
      url.port = String(defaultPort)
    }

    return url.toString()
  } catch {
    return rawUrl
  }
}

export function createResult(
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

export function createErrorResult(
  rawUrl: string,
  protocol: EasyTierProbeProtocol,
  checkedAt: number,
  startedAt: number,
  error: unknown
) {
  return createResult(
    rawUrl,
    protocol,
    "offline",
    Math.round(performance.now() - startedAt),
    checkedAt,
    error instanceof Error ? error.message : "EasyTier 探测失败"
  )
}

export function createHandshakeResult(
  url: string,
  protocol: EasyTierProbeProtocol,
  response: ProbeResponse,
  checkedAt: number,
  startedAt: number
) {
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

export function getUrlPort(url: URL, protocol: EasyTierProbeProtocol) {
  const defaultPort = getEasyTierDefaultPort(protocol)

  if (!defaultPort) {
    throw new Error(`${protocol} 没有默认端口`)
  }

  return url.port ? Number(url.port) : defaultPort
}

export function isAllowedHost(rawUrl: string, allowedHost: string) {
  try {
    return new URL(rawUrl).hostname === allowedHost
  } catch {
    return false
  }
}

export function parseRedirectConnectorUrls(rawUrl: string, location: string) {
  const redirectUrl = new URL(location, rawUrl)

  if (redirectUrl.protocol === "http:" || redirectUrl.protocol === "https:") {
    const queryUrls = Array.from(redirectUrl.searchParams.values()).filter(
      isSupportedProbeUrl
    )

    if (queryUrls.length > 0) {
      return queryUrls
    }

    const nestedUrl = location.replace(`${redirectUrl.protocol}//`, "")

    return isSupportedProbeUrl(nestedUrl) ? [nestedUrl] : []
  }

  return isSupportedProbeUrl(redirectUrl.toString())
    ? [redirectUrl.toString()]
    : []
}

export function parseConnectorUrls(input: string) {
  return input
    .split(/\s+/)
    .map((value) => value.trim())
    .filter(isSupportedProbeUrl)
}

export function isSupportedProbeUrl(rawUrl: string) {
  return getEasyTierProbeProtocol(rawUrl) !== null
}

export function buildUnsupportedProtocolReason(protocol: EasyTierProbeProtocol) {
  if (protocol === "wg") {
    return `${protocol} 需要专用 WireGuard 握手，当前 Node 探测端已识别但未伪造该底层协议`
  }

  if (protocol === "quic") {
    return `${protocol} 需要专用 QUIC 握手，当前 Node 探测端已识别但未伪造该底层协议`
  }

  if (protocol === "faketcp") {
    return `${protocol} 需要专用 FakeTCP 握手，当前 Node 探测端已识别但未伪造该底层协议`
  }

  return `${protocol} 当前尚未实现协议探测`
}
