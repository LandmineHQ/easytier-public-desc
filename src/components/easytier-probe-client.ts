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
  type EasyTierProbeSnapshot,
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
  type EasyTierWsProbeStatus,
} from "@/lib/easytier-node-probe/probe-types"
import {
  getProbeStartReason,
  normalizeEasyTierProbeUrl,
} from "@/lib/easytier-node-probe/shared"

const maxProbeSnapshotRetries = 3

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
    badgeClassName: "border-sky-500/30 bg-sky-100 text-sky-800",
    dotClassName: "bg-sky-500 text-sky-500",
    textClassName: "text-sky-200/90",
  },
  online: {
    label: "Online",
    icon: Activity,
    badgeClassName: "border-emerald-500/30 bg-emerald-100 text-emerald-800",
    dotClassName: "bg-emerald-500 text-emerald-500",
    textClassName: "text-emerald-200/90",
  },
  offline: {
    label: "Offline",
    icon: WifiOff,
    badgeClassName: "border-[#ff4757]/35 bg-[#ff4757]/10 text-[#9f1f2d]",
    dotClassName: "bg-[#ff4757] text-[#ff4757]",
    textClassName: "text-rose-200/90",
  },
  blocked: {
    label: "Blocked",
    icon: ShieldAlert,
    badgeClassName: "border-amber-500/35 bg-amber-100 text-amber-900",
    dotClassName: "bg-amber-400 text-amber-400",
    textClassName: "text-amber-100/90",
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
  return normalizeEasyTierProbeUrl(rawUrl)
}

export async function requestRpcProbeSnapshot() {
  try {
    return await requestRpcProbeSnapshotWithRetry()
  } catch (error) {
    throw new Error(
      `snapshot 接口重试 ${maxProbeSnapshotRetries} 次后仍失败：${getProbeSnapshotErrorMessage(error)}`
    )
  }
}

export function getProbeSnapshotErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message
  }

  return "snapshot 接口请求失败"
}

async function requestRpcProbeSnapshotWithRetry() {
  let lastError: unknown

  for (let retryIndex = 0; retryIndex <= maxProbeSnapshotRetries; retryIndex += 1) {
    try {
      return await requestRpcProbeSnapshotOnce()
    } catch (error) {
      lastError = error

      if (retryIndex < maxProbeSnapshotRetries) {
        await waitForRetryBackoff(retryIndex)
      }
    }
  }

  throw lastError
}

async function requestRpcProbeSnapshotOnce() {
  const response = await fetch("/api/easytier-probe", {
    method: "GET",
    cache: "no-store",
  })

  if (!response.ok) {
    const statusText = response.statusText ? ` ${response.statusText}` : ""

    throw new Error(`snapshot 接口返回 HTTP ${response.status}${statusText}`)
  }

  const data = (await response.json()) as EasyTierProbeSnapshot

  if (!Array.isArray(data.endpoints) || !data.service?.host) {
    throw new Error("snapshot 接口返回格式异常")
  }

  return data
}

function waitForRetryBackoff(retryIndex: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 500 * (retryIndex + 1))
  })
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
