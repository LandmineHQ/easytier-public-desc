import { type EasyTierProbeEndpoint } from "@/lib/easytier-node-probe/probe-types"

export const defaultProbeTimeoutMs = 4000
export const maxProbeTimeoutMs = 10000
export const maxProbeBatchSize = 16

export const customProbeUnavailableReason = "自助查询暂不开放"

export const publicRpcProbeService = {
  id: "landmine-public-rpc",
  label: "EasyTier 公共 RPC",
  host: "rpc.landmine.top",
} as const

export const publicRpcProbeEndpoints = [
  {
    id: "landmine-public-rpc-ws",
    label: "WS",
    protocol: "ws",
    url: `ws://${publicRpcProbeService.host}:80/`,
  },
  {
    id: "landmine-public-rpc-wss",
    label: "WSS",
    protocol: "wss",
    url: `wss://${publicRpcProbeService.host}:443/`,
  },
] as const satisfies readonly EasyTierProbeEndpoint[]
