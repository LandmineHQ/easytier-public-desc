import { NextResponse } from "next/server"

import {
  getEasyTierProbeProtocol,
  normalizeEasyTierProbeUrl,
  probeEasyTierNodeEndpoint,
} from "@/lib/easytier-node-probe"
import { type EasyTierWsProbeResult } from "@/lib/easytier-node-probe/probe-types"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const defaultTimeoutMs = 4000
const maxTimeoutMs = 10000
const maxProbeCount = 16

type ProbeRequestBody = {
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
  const timeoutMs = normalizeTimeout(body.timeoutMs)
  const checkedAt = Date.now()

  const results = await Promise.all(
    urls.map((url) => {
      const normalizedUrl = normalizeEasyTierProbeUrl(url)

      if (!isSupportedEndpoint(normalizedUrl)) {
        return createBlockedResult(
          normalizedUrl,
          checkedAt,
          "请输入完整的 EasyTier 协议地址"
        )
      }

      return probeEasyTierNodeEndpoint(normalizedUrl, {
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

function isSupportedEndpoint(rawUrl: string) {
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
