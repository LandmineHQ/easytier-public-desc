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
