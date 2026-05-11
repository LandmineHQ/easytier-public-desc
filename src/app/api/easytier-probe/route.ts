import { NextResponse } from "next/server"

import {
  EasyTierWsProbe,
  type EasyTierWsProbeResult,
} from "@/lib/easytier-ws-probe"
import { NodeEasyTierWebSocket } from "@/lib/node-easytier-websocket"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

const rpcHost = "rpc.landmine.top"
const defaultTimeoutMs = 4000
const maxTimeoutMs = 10000
const maxProbeCount = 4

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
  const probe = new EasyTierWsProbe({
    timeoutMs,
    websocket: NodeEasyTierWebSocket as unknown as typeof WebSocket,
  })

  const results = await Promise.all(
    urls.map((url) => {
      if (!isAllowedEndpoint(url)) {
        return createBlockedResult(url, checkedAt)
      }

      return probe.probe(url, { timeoutMs })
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

    if (url.hostname !== rpcHost || url.pathname !== "/" || url.search || url.hash) {
      return false
    }

    const port = url.port || (url.protocol === "wss:" ? "443" : "80")

    return (
      (url.protocol === "ws:" && port === "80") ||
      (url.protocol === "wss:" && port === "443")
    )
  } catch {
    return false
  }
}

function createBlockedResult(url: string, checkedAt: number): EasyTierWsProbeResult {
  return {
    url,
    protocol: url.startsWith("wss:") ? "wss" : "ws",
    status: "blocked",
    latencyMs: null,
    checkedAt,
    reason: "仅允许探测公开 RPC 的 ws:80 / wss:443 入口",
  }
}
