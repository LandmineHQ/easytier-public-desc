import { type EasyTierProbeProtocol } from "@/lib/easytier-node-probe/probe-types"

import {
  buildUnsupportedProtocolReason,
  connectorProbeDepth,
  createErrorResult,
  createResult,
  maxConnectorCandidates,
} from "@/lib/easytier-node-probe/shared"
import { type EasyTierNodeProtocolProbe } from "@/lib/easytier-node-probe/types"

type ConnectorResolver = (
  rawUrl: string,
  timeoutMs: number
) => Promise<string[]>

export function createUnsupportedProtocolProbe(
  protocol: EasyTierProbeProtocol
): EasyTierNodeProtocolProbe {
  return {
    protocol,
    kind: "planned",
    async probe(rawUrl) {
      const checkedAt = Date.now()

      return createResult(
        rawUrl,
        protocol,
        "blocked",
        null,
        checkedAt,
        buildUnsupportedProtocolReason(protocol)
      )
    },
  }
}

export function createConnectorProtocolProbe(
  protocol: EasyTierProbeProtocol,
  resolver: ConnectorResolver
): EasyTierNodeProtocolProbe {
  return {
    protocol,
    kind: "connector",
    async probe(rawUrl, context) {
      const checkedAt = Date.now()
      const startedAt = performance.now()

      if ((context.options.depth ?? 0) >= connectorProbeDepth) {
        return createResult(
          rawUrl,
          protocol,
          "blocked",
          null,
          checkedAt,
          "连接器递归层级过深"
        )
      }

      try {
        const candidates = await resolver(rawUrl, context.options.timeoutMs)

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

        const limitedCandidates = candidates.slice(0, maxConnectorCandidates)
        let checkedCandidates = 0
        let blockedCandidates = 0
        let firstFailureReason: string | null = null

        for (const candidate of limitedCandidates) {
          const result = await context.probeRecursive(candidate, {
            depth: (context.options.depth ?? 0) + 1,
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

          checkedCandidates += 1
          blockedCandidates += result.status === "blocked" ? 1 : 0
          firstFailureReason ??= `${candidate}: ${result.reason}`
        }

        const blockedOnly = checkedCandidates > 0 && blockedCandidates === checkedCandidates

        return createResult(
          rawUrl,
          protocol,
          blockedOnly ? "blocked" : "offline",
          Math.round(performance.now() - startedAt),
          checkedAt,
          `${protocol} 已解析但候选地址未完成 EasyTier HandShake${
            firstFailureReason ? `，${firstFailureReason}` : ""
          }`
        )
      } catch (error) {
        return createErrorResult(rawUrl, protocol, checkedAt, startedAt, error)
      }
    },
  }
}
