"use client"

import {
  type CSSProperties,
  type FormEvent,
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
  easyTierProbeProtocols,
  type EasyTierProbeProtocol,
  type EasyTierWsProbeResult,
  type EasyTierWsProbeStatus,
} from "@/lib/easytier-node-probe/probe-types"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

const rpcEndpointConfigs = [
  { protocol: "ws", port: "80" },
  { protocol: "wss", port: "443" },
] as const
const rpcHost = "rpc.landmine.top"
const probeTimeoutMs = 4000
const probeDebounceMs = 150

type RpcProtocol = (typeof rpcEndpointConfigs)[number]["protocol"]
type ProbeViewStatus = EasyTierWsProbeStatus | "probing"

type EndpointProbeState = {
  url: string
  protocol: EasyTierProbeProtocol
  status: ProbeViewStatus
  latencyMs: number | null
  checkedAt: number | null
  reason: string
}

type EndpointProbeMap = Record<string, EndpointProbeState>
type RpcEndpoint = {
  endpoint: string
  probeKey: string
  protocol: RpcProtocol
}
type ProbeRequestOptions = {
  allowArbitrary?: boolean
}
type QueuedProbeResolver = (result: EasyTierWsProbeResult) => void

const queuedProbeKeys = new Set<string>()
const probeResolverQueues = new Map<string, Set<QueuedProbeResolver>>()
const cachedProbeResults = new Map<string, EasyTierWsProbeResult>()
let probeQueueTimer: ReturnType<typeof setTimeout> | null = null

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

function createProbingState(
  endpoint: string,
  protocol: EasyTierProbeProtocol
): EndpointProbeState {
  return {
    url: endpoint,
    protocol,
    status: "probing",
    latencyMs: null,
    checkedAt: null,
    reason: "正在发送 EasyTier 二进制 HandShake",
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function getProbeProtocol(rawUrl: string): EasyTierProbeProtocol {
  try {
    const protocol = new URL(rawUrl).protocol.slice(0, -1).toLowerCase()

    return easyTierProbeProtocols.includes(protocol as EasyTierProbeProtocol)
      ? (protocol as EasyTierProbeProtocol)
      : "tcp"
  } catch {
    return "tcp"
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

function createProbeApiErrorResult(url: string, reason: string): EasyTierWsProbeResult {
  return {
    url,
    protocol: getProbeProtocol(url),
    status: "blocked",
    latencyMs: null,
    checkedAt: Date.now(),
    reason,
  }
}

function getEndpointProbeKey(rawUrl: string) {
  try {
    const url = new URL(rawUrl)
    const protocol = url.protocol.slice(0, -1)
    const config = rpcEndpointConfigs.find((item) => item.protocol === protocol)

    if (config?.port && url.port === config.port) {
      url.port = ""
    }

    return url.toString()
  } catch {
    return rawUrl
  }
}

function createRpcEndpoint(protocol: RpcProtocol, port: string | undefined, showPort: boolean) {
  const shouldShowPort = Boolean(port && showPort)
  const endpoint = `${protocol}://${rpcHost}${shouldShowPort ? `:${port}` : ""}/`

  return {
    endpoint,
    probeKey: getEndpointProbeKey(endpoint),
    protocol,
  }
}

async function probeRpcEndpoints(endpoints: RpcEndpoint[], forceRefresh: boolean) {
  return Promise.all(
    endpoints.map((endpoint) =>
      enqueueEndpointProbe(endpoint, forceRefresh).then((result) => ({
        ...result,
        protocol: endpoint.protocol,
        url: endpoint.endpoint,
      }))
    )
  )
}

function enqueueEndpointProbe(endpoint: RpcEndpoint, forceRefresh: boolean) {
  const cachedResult = cachedProbeResults.get(endpoint.probeKey)

  if (cachedResult && !forceRefresh && !probeResolverQueues.has(endpoint.probeKey)) {
    return Promise.resolve(cachedResult)
  }

  return new Promise<EasyTierWsProbeResult>((resolve) => {
    const existingQueue = probeResolverQueues.get(endpoint.probeKey)

    if (existingQueue) {
      existingQueue.add(resolve)
      return
    }

    const queue = new Set<QueuedProbeResolver>()
    queue.add(resolve)
    probeResolverQueues.set(endpoint.probeKey, queue)
    queuedProbeKeys.add(endpoint.probeKey)

    if (probeQueueTimer) {
      return
    }

    probeQueueTimer = setTimeout(() => {
      flushProbeQueue()
    }, probeDebounceMs)
  })
}

async function flushProbeQueue() {
  const urls = Array.from(queuedProbeKeys)

  queuedProbeKeys.clear()
  probeQueueTimer = null

  if (urls.length === 0) {
    return
  }

  const results = await requestProbeResults(urls)
  const resultByProbeKey = new Map(
    results.map((result) => [getEndpointProbeKey(result.url), result])
  )

  urls.forEach((url) => {
    const result =
      resultByProbeKey.get(url) ??
      createProbeApiErrorResult(url, "本站 EasyTier 探测接口未返回该地址")
    const queue = probeResolverQueues.get(url)

    cachedProbeResults.set(url, result)
    probeResolverQueues.delete(url)
    queue?.forEach((resolve) => {
      resolve(result)
    })
  })
}

async function requestProbeResults(urls: string[], options: ProbeRequestOptions = {}) {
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
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null)
  const [customProbeUrl, setCustomProbeUrl] = useState("")
  const [customProbeState, setCustomProbeState] = useState<EndpointProbeState | null>(null)
  const [isCustomProbing, setIsCustomProbing] = useState(false)
  const [probeStates, setProbeStates] = useState<EndpointProbeMap>({})
  const [probeRunId, setProbeRunId] = useState(0)
  const [lastProbeAt, setLastProbeAt] = useState<number | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedMotionRef = useRef(false)

  const endpoints = useMemo(
    () =>
      rpcEndpointConfigs.map(({ protocol, port }) =>
        createRpcEndpoint(protocol, port, showPort)
      ),
    [showPort]
  )
  const probeEndpoints = useMemo(
    () =>
      rpcEndpointConfigs.map(({ protocol, port }) =>
        createRpcEndpoint(protocol, port, false)
      ),
    []
  )

  const currentProbeStates = endpoints.map(({ endpoint, probeKey, protocol }) => {
    return probeStates[probeKey] ?? createProbingState(endpoint, protocol)
  })
  const aggregateStatus = getAggregateProbeStatus(currentProbeStates)
  const aggregateMeta = probeStatusMeta[aggregateStatus]
  const AggregateIcon = aggregateMeta.icon
  const isProbing = aggregateStatus === "probing"
  const lastProbeLabel = lastProbeAt ? formatProbeTime(lastProbeAt) : "检测中"
  const customProbeKey = customProbeState ? getEndpointProbeKey(customProbeState.url) : null
  const customProbeMeta = customProbeState ? probeStatusMeta[customProbeState.status] : null
  const CustomProbeIcon = customProbeMeta?.icon ?? Activity

  const runProbe = useCallback(() => {
    setProbeRunId((value) => value + 1)
  }, [])

  const runCustomProbe = useCallback(
    async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault()

      const nextUrl = customProbeUrl.trim()

      if (!nextUrl) {
        return
      }

      setCustomProbeUrl(nextUrl)
      setIsCustomProbing(true)
      setCustomProbeState(createProbingState(nextUrl, getProbeProtocol(nextUrl)))

      const [result] = await requestProbeResults([nextUrl], { allowArbitrary: true })

      setCustomProbeState(
        createProbeState(
          result ?? createProbeApiErrorResult(nextUrl, "本站 EasyTier 探测接口未返回该地址")
        )
      )
      setIsCustomProbing(false)
    },
    [customProbeUrl]
  )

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

        probeEndpoints.forEach(({ endpoint, probeKey, protocol }) => {
          next[probeKey] = {
            ...createProbingState(endpoint, protocol),
            checkedAt: current[probeKey]?.checkedAt ?? null,
          }
        })

        return next
      })
    }, 0)

    probeRpcEndpoints(probeEndpoints, probeRunId > 0).then((results) => {
      if (!active) {
        return
      }

      setProbeStates((current) => {
        const next = { ...current }

        results.forEach((result) => {
          next[getEndpointProbeKey(result.url)] = createProbeState(result)
        })

        return next
      })
      setLastProbeAt(Date.now())
    })

    return () => {
      active = false
      clearTimeout(probingTimerId)
    }
  }, [probeEndpoints, probeRunId])

  useGSAP(
    () => {
      reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const stage = stageRef.current

      if (!stage || reducedMotionRef.current) {
        return
      }

      gsap.from("[data-main-card]", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
      })

      gsap.from("[data-custom-card]", {
        y: 20,
        opacity: 0,
        duration: 0.55,
        delay: 0.18,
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

      const rotateXTo = gsap.quickTo(stage, "rotateX", {
        duration: 0.85,
        ease: "power3.out",
      })
      const rotateYTo = gsap.quickTo(stage, "rotateY", {
        duration: 0.85,
        ease: "power3.out",
      })
      const liftTo = gsap.quickTo(stage, "y", {
        duration: 0.85,
        ease: "power3.out",
      })

      const resetStage = () => {
        rotateXTo(0)
        rotateYTo(0)
        liftTo(0)
      }

      const handleWindowPointerMove = (event: globalThis.PointerEvent) => {
        const rect = stage.getBoundingClientRect()
        const offsetX =
          (event.clientX - (rect.left + rect.width / 2)) / window.innerWidth
        const offsetY =
          (event.clientY - (rect.top + rect.height / 2)) / window.innerHeight

        rotateXTo(clamp(-offsetY * 8, -1.6, 1.6))
        rotateYTo(clamp(offsetX * 10, -2.4, 2.4))
        liftTo(-1.5)
      }

      window.addEventListener("pointermove", handleWindowPointerMove, { passive: true })
      window.addEventListener("blur", resetStage)
      document.documentElement.addEventListener("mouseleave", resetStage)

      return () => {
        window.removeEventListener("pointermove", handleWindowPointerMove)
        window.removeEventListener("blur", resetStage)
        document.documentElement.removeEventListener("mouseleave", resetStage)
        resetStage()
      }
    },
    { scope: rootRef }
  )

  async function copyEndpoint(endpoint: string, targetKey = endpoint) {
    try {
      await navigator.clipboard.writeText(endpoint)
      setCopiedTarget(targetKey)

      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }

      resetTimerRef.current = setTimeout(() => {
        setCopiedTarget(null)
      }, 1200)
    } catch {
      setCopiedTarget(null)
    }
  }

  return (
    <div ref={rootRef} className="w-full">
      <div
        ref={stageRef}
        className="mx-auto flex max-w-4xl flex-col gap-4"
        style={
          {
            transformStyle: "preserve-3d",
          } as CSSProperties
        }
      >
        <div
          data-main-card
          className="relative rounded-lg p-px shadow-[0_24px_72px_rgba(8,145,178,0.2)]"
        >
          <div className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(34,211,238,0.72),rgba(52,211,153,0.62),rgba(125,211,252,0.34),rgba(34,211,238,0.72))]" />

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
                    本站实时判断 RPC 入口是否可达。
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
                  {endpoints.map(({ protocol, endpoint, probeKey }) => {
                    const copied = copiedTarget === probeKey
                    const probeState = probeStates[probeKey] ?? createProbingState(endpoint, protocol)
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
                              onClick={() => copyEndpoint(endpoint, probeKey)}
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

        <div
          data-custom-card
          className="relative rounded-lg p-px shadow-[0_20px_56px_rgba(6,182,212,0.16)]"
        >
          <div className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(34,211,238,0.62),rgba(45,212,191,0.18),rgba(8,47,73,0.82))]" />

          <Card className="relative overflow-hidden rounded-[7px] border-0 bg-[#061320]/98 py-0 text-slate-100 shadow-none">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(34,211,238,0.12),transparent)]" />
            <CardHeader className="relative gap-3 p-5 sm:p-6">
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-emerald-300/20 bg-emerald-300/10 text-emerald-200 shadow-[0_0_28px_rgba(16,185,129,0.16)]">
                  <Activity className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-lg font-semibold text-white sm:text-xl">
                      自定义检测
                    </CardTitle>
                    {customProbeMeta ? (
                      <Badge className={cn("gap-1", customProbeMeta.badgeClassName)} variant="outline">
                        <CustomProbeIcon
                          className={cn("size-3", customProbeState?.status === "probing" && "animate-spin")}
                        />
                        {customProbeMeta.label}
                      </Badge>
                    ) : null}
                  </div>
                  <CardDescription className="mt-1 text-slate-400">
                    输入任意 EasyTier 地址，直接发起二进制 HandShake 检测。
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="relative space-y-4 p-5 pt-0 sm:p-6 sm:pt-0">
              <form className="space-y-3" onSubmit={runCustomProbe}>
                <div className="flex flex-col gap-3 lg:flex-row">
                  <input
                    value={customProbeUrl}
                    onChange={(event) => setCustomProbeUrl(event.target.value)}
                    placeholder="tcp://demo.example.com:11010/ 或 https://connector.example.com/"
                    className="h-11 w-full rounded-lg border border-cyan-300/15 bg-slate-950/80 px-3 font-mono text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/35 focus:ring-2 focus:ring-cyan-300/15"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                  <Button
                    type="submit"
                    className="h-11 shrink-0 bg-cyan-300/14 text-cyan-100 hover:bg-cyan-300/18 lg:min-w-32"
                    disabled={isCustomProbing || !customProbeUrl.trim()}
                  >
                    {isCustomProbing ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <Activity className="size-4" />
                    )}
                    {isCustomProbing ? "检测中" : "检测地址"}
                  </Button>
                </div>
                <p className="text-xs leading-5 text-slate-400">
                  支持 <code className="text-cyan-100">tcp://</code> <code className="text-cyan-100">udp://</code>{" "}
                  <code className="text-cyan-100">ws://</code> <code className="text-cyan-100">wss://</code>{" "}
                  <code className="text-cyan-100">http://</code> <code className="text-cyan-100">https://</code>{" "}
                  <code className="text-cyan-100">txt://</code> <code className="text-cyan-100">srv://</code>{" "}
                  <code className="text-cyan-100">src://</code>。需带完整协议头；专用底层协议当前会返回已识别但未伪造握手。
                </p>
              </form>

              {customProbeState ? (
                <div className="rounded-lg border border-cyan-300/15 bg-[#020817]/92 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Badge
                        variant="outline"
                        className="h-6 shrink-0 border-cyan-300/15 bg-cyan-300/10 text-cyan-100 uppercase"
                      >
                        {customProbeState.protocol}
                      </Badge>
                      <code className="min-w-0 break-all font-mono text-sm text-slate-50 sm:text-base">
                        {customProbeState.url}
                      </code>
                    </div>
                    <div className="flex shrink-0 items-center justify-end gap-2 self-end sm:self-auto">
                      <Badge className={cn("h-6 gap-1", customProbeMeta?.badgeClassName)} variant="outline">
                        <CustomProbeIcon
                          className={cn("size-3", customProbeState.status === "probing" && "animate-spin")}
                        />
                        {customProbeMeta?.label}
                      </Badge>
                      <span className="w-14 text-right font-mono text-xs text-slate-400">
                        {customProbeState.latencyMs === null ? "--" : `${customProbeState.latencyMs}ms`}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        className="border-cyan-300/15 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300/15"
                        title={`复制 ${customProbeState.protocol} 地址`}
                        aria-label={`复制 ${customProbeState.protocol} 地址`}
                        onClick={() => copyEndpoint(customProbeState.url, customProbeKey ?? customProbeState.url)}
                      >
                        {copiedTarget === (customProbeKey ?? customProbeState.url) ? (
                          <Check className="size-3.5 text-emerald-300" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className={cn("min-w-0", customProbeMeta?.textClassName)}>
                      {customProbeState.reason}
                    </span>
                    {customProbeState.checkedAt ? (
                      <time
                        className="text-slate-500"
                        dateTime={new Date(customProbeState.checkedAt).toISOString()}
                      >
                        检测 {formatProbeTime(customProbeState.checkedAt)}
                      </time>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-cyan-300/15 bg-cyan-300/[0.03] p-4 text-sm text-slate-400">
                  输入任意 EasyTier 地址后，这里会显示实时探测结果和握手原因。
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
