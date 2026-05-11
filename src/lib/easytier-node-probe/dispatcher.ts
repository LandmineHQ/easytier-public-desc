import { type EasyTierWsProbeResult } from "@/lib/easytier-node-probe/probe-types"

import { getProtocolProbe } from "@/lib/easytier-node-probe/registry"
import {
  createErrorResult,
  createResult,
  getEasyTierProbeProtocol,
  isAllowedHost,
} from "@/lib/easytier-node-probe/shared"
import {
  type EasyTierNodeProbeContext,
  type EasyTierNodeProbeOptions,
} from "@/lib/easytier-node-probe/types"

export async function probeEasyTierNodeEndpoint(
  rawUrl: string,
  options: EasyTierNodeProbeOptions
): Promise<EasyTierWsProbeResult> {
  const checkedAt = Date.now()
  const startedAt = performance.now()
  const protocol = getEasyTierProbeProtocol(rawUrl)

  if (!protocol) {
    return createResult(rawUrl, "tcp", "blocked", null, checkedAt, "EasyTier 协议不支持")
  }

  if (options.allowedHost && !isAllowedHost(rawUrl, options.allowedHost)) {
    return createResult(
      rawUrl,
      protocol,
      "blocked",
      null,
      checkedAt,
      "探测地址不在允许范围内"
    )
  }

  const probe = getProtocolProbe(protocol)

  if (!probe) {
    return createResult(rawUrl, protocol, "blocked", null, checkedAt, "EasyTier 协议不支持")
  }

  const context: EasyTierNodeProbeContext = {
    options,
    probeRecursive: (nextRawUrl, overrideOptions = {}) =>
      probeEasyTierNodeEndpoint(nextRawUrl, {
        ...options,
        ...overrideOptions,
      }),
  }

  try {
    return await probe.probe(rawUrl, context)
  } catch (error) {
    return createErrorResult(rawUrl, protocol, checkedAt, startedAt, error)
  }
}
