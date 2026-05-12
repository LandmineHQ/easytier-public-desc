export const easyTierListenerProtocols = [
  "tcp",
  "udp",
  "wg",
  "ws",
  "wss",
  "quic",
  "faketcp",
] as const

export const easyTierConnectorProtocols = [
  "http",
  "https",
  "txt",
  "srv",
] as const

export const easyTierDirectProbeProtocols = ["tcp", "udp", "ws", "wss"] as const

export const easyTierProbeProtocols = [
  ...easyTierListenerProtocols,
  ...easyTierConnectorProtocols,
] as const

export type EasyTierListenerProtocol = (typeof easyTierListenerProtocols)[number]
export type EasyTierConnectorProtocol = (typeof easyTierConnectorProtocols)[number]
export type EasyTierDirectProbeProtocol = (typeof easyTierDirectProbeProtocols)[number]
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
