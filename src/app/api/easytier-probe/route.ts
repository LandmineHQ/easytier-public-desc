import { NextResponse } from "next/server"

import {
  getEasyTierProbeProtocol,
  getExplicitUrlPort,
  isDirectProbeProtocol,
  normalizeEasyTierProbeUrl,
  probeEasyTierNodeEndpoint,
} from "@/lib/easytier-node-probe"
import { type EasyTierWsProbeResult } from "@/lib/easytier-node-probe/probe-types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const rpcHost = "rpc.landmine.top"
const defaultTimeoutMs = 4000
const maxTimeoutMs = 10000
const maxProbeCount = 16
const rpcEndpointPorts = {
  ws: "80",
  wss: "443",
} as const

type ProbeRequestBody = {
  allowArbitrary?: unknown
  urls?: unknown
  timeoutMs?: unknown
}

export async function POST(request: Request) {
  let body: ProbeRequestBody

  try {
    body = (await request.json()) as ProbeRequestBody
  } catch {
    return NextResponse.json({ results: [] }, { status: 400 })
  }

  const urls = Array.isArray(body.urls)
    ? body.urls.filter((url): url is string => typeof url === "string").slice(0, maxProbeCount)
    : []
  const allowArbitrary = body.allowArbitrary === true
  const timeoutMs = normalizeTimeout(body.timeoutMs)
  const checkedAt = Date.now()

  const results = await Promise.all(
    urls.map((url) => {
      const normalizedUrl = allowArbitrary ? normalizeEasyTierProbeUrl(url) : url.trim()
      const allowed = allowArbitrary
        ? isSupportedCustomEndpoint(normalizedUrl)
        : isAllowedEndpoint(normalizedUrl)

      if (!allowed) {
        return createBlockedResult(
          normalizedUrl,
          checkedAt,
          allowArbitrary
            ? "请输入完整的 EasyTier 协议地址"
            : "仅允许探测公开 RPC 的 EasyTier 协议入口"
        )
      }

      return probeEasyTierNodeEndpoint(normalizedUrl, {
        allowedHost: allowArbitrary ? undefined : rpcHost,
        timeoutMs,
      })
    })
  )

  return NextResponse.json({ results })
}

function normalizeTimeout(timeoutMs: unknown) {
  if (typeof timeoutMs !== "number" || !Number.isFinite(timeoutMs)) {
    return defaultTimeoutMs
  }

  return Math.min(Math.max(Math.round(timeoutMs), 1000), maxTimeoutMs)
}

function isAllowedEndpoint(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = getEasyTierProbeProtocol(rawUrl)

    if (!protocol || url.hostname !== rpcHost || url.pathname !== "/" || url.search || url.hash) {
      return false
    }

    if (!isDirectProbeProtocol(protocol)) {
      return false
    }

    const configuredPort = rpcEndpointPorts[protocol as keyof typeof rpcEndpointPorts]

    if (!configuredPort) {
      return false
    }

    return getExplicitUrlPort(rawUrl) === configuredPort
  } catch {
    return false
  }
}

function isSupportedCustomEndpoint(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = getEasyTierProbeProtocol(rawUrl)

    return Boolean(protocol && url.hostname && !url.username && !url.password)
  } catch {
    return false
  }
}

function createBlockedResult(
  url: string,
  checkedAt: number,
  reason: string
): EasyTierWsProbeResult {
  const protocol = getEasyTierProbeProtocol(url) ?? "tcp"

  return {
    url,
    protocol,
    status: "blocked",
    latencyMs: null,
    checkedAt,
    reason,
  }
}
