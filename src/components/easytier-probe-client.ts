"use client"

import {
  Activity,
  LoaderCircle,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from "lucide-react"

import {
  easyTierProbeProtocols,
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
  type EasyTierWsProbeStatus,
} from "@/lib/easytier-node-probe/probe-types"
import { getProbeStartReason } from "@/lib/easytier-node-probe/shared"

const probeTimeoutMs = 4000

type ProbeRequestOptions = {
  allowArbitrary?: boolean
}

export type ProbeViewStatus = EasyTierWsProbeStatus | "probing"

export type EndpointProbeState = {
  url: string
  protocol: EasyTierProbeProtocol
  status: ProbeViewStatus
  latencyMs: number | null
  checkedAt: number | null
  reason: string
}

export const probeStatusMeta: Record<
  ProbeViewStatus,
  {
    label: string
    icon: LucideIcon
    badgeClassName: string
    dotClassName: string
    textClassName: string
  }
> = {
  probing: {
    label: "Checking",
    icon: LoaderCircle,
    badgeClassName: "border-sky-300/25 bg-sky-300/10 text-sky-100",
    dotClassName: "bg-sky-300",
    textClassName: "text-sky-200/80",
  },
  online: {
    label: "Online",
    icon: Activity,
    badgeClassName: "border-emerald-300/25 bg-emerald-300/10 text-emerald-200",
    dotClassName: "bg-emerald-300",
    textClassName: "text-emerald-200/80",
  },
  offline: {
    label: "Offline",
    icon: WifiOff,
    badgeClassName: "border-rose-300/25 bg-rose-300/10 text-rose-200",
    dotClassName: "bg-rose-300",
    textClassName: "text-rose-200/80",
  },
  blocked: {
    label: "Blocked",
    icon: ShieldAlert,
    badgeClassName: "border-amber-300/25 bg-amber-300/10 text-amber-100",
    dotClassName: "bg-amber-300",
    textClassName: "text-amber-100/80",
  },
}

export function createProbingState(
  endpoint: string,
  protocol: EasyTierProbeProtocol
): EndpointProbeState {
  return {
    url: endpoint,
    protocol,
    status: "probing",
    latencyMs: null,
    checkedAt: null,
    reason: getProbeStartReason(protocol),
  }
}

export function getProbeProtocol(rawUrl: string): EasyTierProbeProtocol {
  try {
    const protocol = new URL(rawUrl).protocol.slice(0, -1).toLowerCase()

    return easyTierProbeProtocols.includes(protocol as EasyTierProbeProtocol)
      ? (protocol as EasyTierProbeProtocol)
      : "tcp"
  } catch {
    return "tcp"
  }
}

export function createProbeState(result: EasyTierWsProbeResult): EndpointProbeState {
  return {
    url: result.url,
    protocol: result.protocol,
    status: result.status,
    latencyMs: result.latencyMs,
    checkedAt: result.checkedAt,
    reason: result.reason,
  }
}

export function createProbeApiErrorResult(url: string, reason: string): EasyTierWsProbeResult {
  return {
    url,
    protocol: getProbeProtocol(url),
    status: "blocked",
    latencyMs: null,
    checkedAt: Date.now(),
    reason,
  }
}

export function getEndpointProbeKey(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = url.protocol.slice(0, -1)

    if (
      (protocol === "ws" && url.port === "80") ||
      (protocol === "wss" && url.port === "443")
    ) {
      url.port = ""
    }

    return url.toString()
  } catch {
    return rawUrl
  }
}

export async function requestProbeResults(
  urls: string[],
  options: ProbeRequestOptions = {}
) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => {
    controller.abort()
  }, probeTimeoutMs + 1500)

  try {
    const response = await fetch("/api/easytier-probe", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        allowArbitrary: options.allowArbitrary === true,
        urls,
        timeoutMs: probeTimeoutMs,
      }),
      cache: "no-store",
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error("probe api failed")
    }

    const data = (await response.json()) as { results?: EasyTierWsProbeResult[] }

    if (!Array.isArray(data.results)) {
      throw new Error("probe api returned invalid payload")
    }

    return data.results
  } catch {
    return urls.map((url) => createProbeApiErrorResult(url, "本站 EasyTier 探测接口不可用"))
  } finally {
    clearTimeout(timeoutId)
  }
}

export function getAggregateProbeStatus(states: EndpointProbeState[]): ProbeViewStatus {
  if (states.some((state) => state.status === "probing")) {
    return "probing"
  }

  if (states.some((state) => state.status === "online")) {
    return "online"
  }

  if (states.every((state) => state.status === "blocked")) {
    return "blocked"
  }

  return "offline"
}

export function formatProbeTime(timestamp: number) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(timestamp)
}
