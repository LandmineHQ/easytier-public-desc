import type {
  EasyTierProbeProtocol,
  EasyTierWsProbeResult,
} from "@/lib/easytier-node-probe/probe-types"

export type EasyTierNodeProtocolProbeKind = "direct" | "connector" | "planned"

export type EasyTierNodeProbeOptions = {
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
  readonly kind: EasyTierNodeProtocolProbeKind
  probe(
    rawUrl: string,
    context: EasyTierNodeProbeContext
  ): Promise<EasyTierWsProbeResult>
}
