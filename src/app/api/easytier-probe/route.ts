import { NextResponse } from "next/server"

import {
  getEasyTierDefaultPort,
  getEasyTierProbeProtocol,
  probeEasyTierNodeEndpoint,
} from "@/lib/easytier-node-probe"
import { type EasyTierWsProbeResult } from "@/lib/easytier-ws-probe"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const rpcHost = "rpc.landmine.top"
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
      if (!isAllowedEndpoint(url)) {
        return createBlockedResult(url, checkedAt)
      }

      return probeEasyTierNodeEndpoint(url, { allowedHost: rpcHost, timeoutMs })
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

    const defaultPort = getEasyTierDefaultPort(protocol)

    if (!defaultPort) {
      return !url.port
    }

    return !url.port || Number(url.port) === defaultPort
  } catch {
    return false
  }
}

function createBlockedResult(url: string, checkedAt: number): EasyTierWsProbeResult {
  const protocol = getEasyTierProbeProtocol(url) ?? "tcp"

  return {
    url,
    protocol,
    status: "blocked",
    latencyMs: null,
    checkedAt,
    reason: "仅允许探测公开 RPC 的 EasyTier 协议入口",
  }
}
