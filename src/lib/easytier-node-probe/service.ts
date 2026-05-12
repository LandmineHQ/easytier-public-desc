import {
  customProbeUnavailableReason,
  defaultProbeTimeoutMs,
  maxProbeBatchSize,
  maxProbeTimeoutMs,
  publicRpcProbeEndpoints,
  publicRpcProbeService,
} from "@/lib/easytier-node-probe/config"
import { probeEasyTierNodeEndpoint } from "@/lib/easytier-node-probe/dispatcher"
import {
  getImplementedDirectProbeProtocols,
  getPlannedListenerProbeProtocols,
  getProtocolProbe,
} from "@/lib/easytier-node-probe/registry"
import {
  createResult,
  getEasyTierProbeProtocol,
  normalizeEasyTierProbeUrl,
} from "@/lib/easytier-node-probe/shared"
import {
  type EasyTierProbeEndpointResult,
  type EasyTierProbeSnapshot,
  type EasyTierWsProbeResult,
} from "@/lib/easytier-node-probe/probe-types"

export type EasyTierProbeRequestOptions = {
  timeoutMs?: unknown
}

export async function getPublicRpcProbeSnapshot(
  options: EasyTierProbeRequestOptions = {}
): Promise<EasyTierProbeSnapshot> {
  const timeoutMs = normalizeProbeTimeout(options.timeoutMs)
  const results = await probeEasyTierUrls(
    publicRpcProbeEndpoints.map((endpoint) => endpoint.url),
    { timeoutMs }
  )

  return {
    service: publicRpcProbeService,
    endpoints: publicRpcProbeEndpoints.map((endpoint, index) => ({
      ...endpoint,
      result: results[index],
    })) satisfies EasyTierProbeEndpointResult[],
    checkedAt: Date.now(),
    customProbe: getCustomProbeAvailability(),
    supportedProtocols: {
      direct: getImplementedDirectProbeProtocols(),
      planned: getPlannedListenerProbeProtocols(),
    },
  }
}

export async function probeEasyTierUrls(
  rawUrls: readonly string[],
  options: { timeoutMs: number }
) {
  const checkedAt = Date.now()
  const urls = rawUrls.slice(0, maxProbeBatchSize)

  return Promise.all(
    urls.map((rawUrl) => {
      const normalizedUrl = normalizeEasyTierProbeUrl(rawUrl)

      if (!isSupportedProbeEndpoint(normalizedUrl)) {
        return createBlockedProbeResult(
          normalizedUrl,
          checkedAt,
          "请输入完整的 EasyTier 协议地址"
        )
      }

      return probeEasyTierNodeEndpoint(normalizedUrl, {
        timeoutMs: options.timeoutMs,
      })
    })
  )
}

export function getCustomProbeAvailability() {
  return {
    enabled: false,
    reason: customProbeUnavailableReason,
  } as const
}

export function normalizeProbeTimeout(timeoutMs: unknown) {
  if (typeof timeoutMs !== "number" || !Number.isFinite(timeoutMs)) {
    return defaultProbeTimeoutMs
  }

  return Math.min(Math.max(Math.round(timeoutMs), 1000), maxProbeTimeoutMs)
}

function isSupportedProbeEndpoint(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = getEasyTierProbeProtocol(rawUrl)

    return Boolean(
      protocol &&
        getProtocolProbe(protocol) &&
        url.hostname &&
        !url.username &&
        !url.password
    )
  } catch {
    return false
  }
}

function createBlockedProbeResult(
  url: string,
  checkedAt: number,
  reason: string
): EasyTierWsProbeResult {
  const protocol = getEasyTierProbeProtocol(url) ?? "tcp"

  return createResult(url, protocol, "blocked", null, checkedAt, reason)
}
