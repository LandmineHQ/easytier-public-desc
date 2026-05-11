"use client"

import {
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  Activity,
  Check,
  Copy,
  LoaderCircle,
  RadioTower,
  RefreshCcw,
  ShieldAlert,
  WifiOff,
  type LucideIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import {
  type EasyTierWsProbeResult,
  type EasyTierWsProbeStatus,
} from "@/lib/easytier-ws-probe"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

const rpcEndpointConfigs = [
  { protocol: "ws", port: "80" },
  { protocol: "wss", port: "443" },
] as const
const rpcHost = "rpc.landmine.top"
const probeTimeoutMs = 4000

type RpcProtocol = (typeof rpcEndpointConfigs)[number]["protocol"]
type ProbeViewStatus = EasyTierWsProbeStatus | "probing"

type EndpointProbeState = {
  url: string
  protocol: RpcProtocol
  status: ProbeViewStatus
  latencyMs: number | null
  checkedAt: number | null
  reason: string
}

type EndpointProbeMap = Record<string, EndpointProbeState>
type RpcEndpoint = {
  endpoint: string
  protocol: RpcProtocol
}

const probeStatusMeta: Record<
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

function createProbingState(endpoint: string, protocol: RpcProtocol): EndpointProbeState {
  return {
    url: endpoint,
    protocol,
    status: "probing",
    latencyMs: null,
    checkedAt: null,
    reason: "正在发送 EasyTier 二进制 HandShake",
  }
}

function createProbeState(result: EasyTierWsProbeResult): EndpointProbeState {
  return {
    url: result.url,
    protocol: result.protocol,
    status: result.status,
    latencyMs: result.latencyMs,
    checkedAt: result.checkedAt,
    reason: result.reason,
  }
}

function createProbeErrorState(endpoint: RpcEndpoint, reason: string): EasyTierWsProbeResult {
  return {
    url: endpoint.endpoint,
    protocol: endpoint.protocol,
    status: "blocked",
    latencyMs: null,
    checkedAt: Date.now(),
    reason,
  }
}

async function probeRpcEndpoints(endpoints: RpcEndpoint[]) {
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
        urls: endpoints.map(({ endpoint }) => endpoint),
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
    return endpoints.map((endpoint) =>
      createProbeErrorState(endpoint, "本站 EasyTier 探测接口不可用")
    )
  } finally {
    clearTimeout(timeoutId)
  }
}

function getAggregateProbeStatus(states: EndpointProbeState[]): ProbeViewStatus {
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

function formatProbeTime(timestamp: number) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(timestamp)
}

export function RpcEndpointsCard() {
  const [showPort, setShowPort] = useState(true)
  const [copiedProtocol, setCopiedProtocol] = useState<string | null>(null)
  const [probeStates, setProbeStates] = useState<EndpointProbeMap>({})
  const [probeRunId, setProbeRunId] = useState(0)
  const [lastProbeAt, setLastProbeAt] = useState<number | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedMotionRef = useRef(false)

  const endpoints = useMemo(
    () =>
      rpcEndpointConfigs.map(({ protocol, port }) => ({
        protocol,
        endpoint: `${protocol}://${rpcHost}${showPort ? `:${port}` : ""}/`,
      })),
    [showPort]
  )

  const currentProbeStates = endpoints.map(({ endpoint, protocol }) => {
    return probeStates[endpoint] ?? createProbingState(endpoint, protocol)
  })
  const aggregateStatus = getAggregateProbeStatus(currentProbeStates)
  const aggregateMeta = probeStatusMeta[aggregateStatus]
  const AggregateIcon = aggregateMeta.icon
  const isProbing = aggregateStatus === "probing"
  const lastProbeLabel = lastProbeAt ? formatProbeTime(lastProbeAt) : "检测中"

  const runProbe = useCallback(() => {
    setProbeRunId((value) => value + 1)
  }, [])

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    const probingTimerId = setTimeout(() => {
      if (!active) {
        return
      }

      setProbeStates((current) => {
        const next = { ...current }

        endpoints.forEach(({ endpoint, protocol }) => {
          next[endpoint] = {
            ...createProbingState(endpoint, protocol),
            checkedAt: current[endpoint]?.checkedAt ?? null,
          }
        })

        return next
      })
    }, 0)

    probeRpcEndpoints(endpoints).then((results) => {
      if (!active) {
        return
      }

      setProbeStates((current) => {
        const next = { ...current }

        results.forEach((result) => {
          next[result.url] = createProbeState(result)
        })

        return next
      })
      setLastProbeAt(Date.now())
    })

    return () => {
      active = false
      clearTimeout(probingTimerId)
    }
  }, [endpoints, probeRunId])

  useGSAP(
    () => {
      reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (reducedMotionRef.current) {
        return
      }

      gsap.from("[data-main-card]", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
      })

      gsap.from("[data-endpoint-row]", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        delay: 0.15,
        stagger: 0.08,
        ease: "power3.out",
      })

      gsap.to("[data-status-dot]", {
        scale: 1.55,
        opacity: 0.28,
        duration: 1.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      })
    },
    { scope: rootRef }
  )

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const stage = stageRef.current

    if (!stage || reducedMotionRef.current) {
      return
    }

    const rect = stage.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height

    gsap.to(stage, {
      rotateX: (0.5 - y) * 1.1,
      rotateY: (x - 0.5) * 1.6,
      y: -1,
      duration: 0.8,
      ease: "power3.out",
      overwrite: "auto",
      transformPerspective: 900,
      transformOrigin: "center",
    })
  }

  function handlePointerLeave() {
    const stage = stageRef.current

    if (!stage || reducedMotionRef.current) {
      return
    }

    gsap.to(stage, {
      rotateX: 0,
      rotateY: 0,
      y: 0,
      duration: 0.9,
      ease: "power4.out",
      overwrite: "auto",
    })
  }

  async function copyEndpoint(endpoint: string, protocol: string) {
    try {
      await navigator.clipboard.writeText(endpoint)
      setCopiedProtocol(protocol)

      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }

      resetTimerRef.current = setTimeout(() => {
        setCopiedProtocol(null)
      }, 1200)
    } catch {
      setCopiedProtocol(null)
    }
  }

  return (
    <div ref={rootRef} className="w-full">
      <div
        ref={stageRef}
        data-main-card
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative mx-auto max-w-4xl rounded-lg p-px shadow-[0_24px_72px_rgba(8,145,178,0.2)]"
        style={
          {
            transformStyle: "preserve-3d",
          } as CSSProperties
        }
      >
        <div
          className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(34,211,238,0.72),rgba(52,211,153,0.62),rgba(125,211,252,0.34),rgba(34,211,238,0.72))]"
        />

        <Card className="relative overflow-hidden rounded-[7px] border-0 bg-[#071827]/98 py-0 text-slate-100 shadow-none">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(34,211,238,0.16),transparent)]" />
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-[radial-gradient(circle,rgba(34,211,238,0.14),transparent_64%)]" />
          <CardHeader className="relative gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-200 shadow-[0_0_30px_rgba(34,211,238,0.18)]">
                <RadioTower className="size-5" />
                <span
                  data-status-dot
                  className={cn("absolute -right-1 -top-1 size-3 rounded-full", aggregateMeta.dotClassName)}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl font-semibold text-white sm:text-2xl">
                    RPC 接入面板
                  </CardTitle>
                  <Badge className={cn("gap-1", aggregateMeta.badgeClassName)} variant="outline">
                    <AggregateIcon className={cn("size-3", isProbing && "animate-spin")} />
                    {aggregateMeta.label}
                  </Badge>
                </div>
                <CardDescription className="mt-1 text-slate-400">
                  页面会请求本站探测端发送 EasyTier 二进制 HandShake，实时判断 RPC 入口是否可达。
                </CardDescription>
              </div>
            </div>

            <CardAction>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="border-cyan-300/15 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300/15"
                  title="重新探测"
                  aria-label="重新探测 RPC 状态"
                  disabled={isProbing}
                  onClick={runProbe}
                >
                  <RefreshCcw className={cn("size-3.5", isProbing && "animate-spin")} />
                </Button>
                <label className="flex items-center gap-2 rounded-lg border border-cyan-300/15 bg-slate-950/50 py-1.5 pl-1.5 pr-3 text-sm text-slate-300 shadow-[0_12px_30px_rgba(2,8,23,0.25)]">
                  <span
                    className="pointer-events-none hidden size-10 overflow-hidden rounded-md border border-cyan-300/15 bg-cyan-300/10 sm:block"
                    aria-hidden="true"
                  >
                    <span className="flex size-full items-center justify-center text-cyan-100">
                      <RadioTower className="size-4" />
                    </span>
                  </span>
                  <span className="whitespace-nowrap">显示端口</span>
                  <Switch
                    size="sm"
                    checked={showPort}
                    onCheckedChange={setShowPort}
                    aria-label="显示端口"
                  />
                </label>
              </div>
            </CardAction>
          </CardHeader>

          <CardContent className="relative p-5 pt-0 sm:p-6 sm:pt-0">
            <div className="mb-4 overflow-hidden rounded-lg border border-cyan-300/15 bg-[#020817]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-center justify-between border-b border-cyan-300/10 px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-red-400" />
                  <span className="size-2 rounded-full bg-amber-300" />
                  <span className="size-2 rounded-full bg-emerald-400" />
                </div>
                <div className="flex min-w-0 items-center gap-3">
                  <span className="hidden text-xs text-slate-500 sm:inline">上次 {lastProbeLabel}</span>
                  <span className="font-mono text-xs uppercase tracking-[0.12em] text-cyan-100/45">{rpcHost}</span>
                </div>
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                {endpoints.map(({ protocol, endpoint }) => {
                  const copied = copiedProtocol === protocol
                  const probeState = probeStates[endpoint] ?? createProbingState(endpoint, protocol)
                  const stateMeta = probeStatusMeta[probeState.status]
                  const StateIcon = stateMeta.icon
                  const latencyLabel =
                    probeState.latencyMs === null ? "--" : `${probeState.latencyMs}ms`

                  return (
                    <div
                      key={protocol}
                      data-endpoint-row
                      className="group/endpoint relative overflow-hidden rounded-lg border border-cyan-300/10 bg-cyan-300/[0.035] px-3 py-3 text-slate-100 transition-colors hover:border-cyan-300/35 hover:bg-cyan-300/[0.06] sm:px-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-6 shrink-0 border-cyan-300/15 bg-cyan-300/10 text-cyan-100 uppercase",
                              protocol === "wss" && "border-emerald-300/25 bg-emerald-300/10 text-emerald-200"
                            )}
                          >
                            {protocol}
                          </Badge>
                          <code className="min-w-0 break-all font-mono text-sm text-slate-50 sm:text-base">
                            {endpoint}
                          </code>
                        </div>
                        <div className="flex shrink-0 items-center justify-end gap-2 self-end sm:self-auto">
                          <Badge className={cn("h-6 gap-1", stateMeta.badgeClassName)} variant="outline">
                            <StateIcon className={cn("size-3", probeState.status === "probing" && "animate-spin")} />
                            {stateMeta.label}
                          </Badge>
                          <span className="w-14 text-right font-mono text-xs text-slate-400">{latencyLabel}</span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            className="border-cyan-300/15 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300/15"
                            title={`复制 ${protocol} 地址`}
                            aria-label={`复制 ${protocol} 地址`}
                            onClick={() => copyEndpoint(endpoint, protocol)}
                          >
                            {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
                          </Button>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span className={cn("min-w-0", stateMeta.textClassName)}>{probeState.reason}</span>
                        {probeState.checkedAt ? (
                          <time className="text-slate-500" dateTime={new Date(probeState.checkedAt).toISOString()}>
                            检测 {formatProbeTime(probeState.checkedAt)}
                          </time>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
