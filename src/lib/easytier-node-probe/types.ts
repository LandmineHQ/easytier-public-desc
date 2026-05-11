import type {
  EasyTierProbeProtocol,
  EasyTierWsProbeResult,
} from "@/lib/easytier-node-probe/probe-types"

export type EasyTierNodeProbeOptions = {
  allowedHost?: string
  depth?: number
  timeoutMs: number
}

export type EasyTierNodeProbeContext = {
  options: EasyTierNodeProbeOptions
  probeRecursive: (
    rawUrl: string,
    overrideOptions?: Partial<EasyTierNodeProbeOptions>
  ) => Promise<EasyTierWsProbeResult>
}

export interface EasyTierNodeProtocolProbe {
  readonly protocol: EasyTierProbeProtocol
  probe(
    rawUrl: string,
    context: EasyTierNodeProbeContext
  ): Promise<EasyTierWsProbeResult>
}
