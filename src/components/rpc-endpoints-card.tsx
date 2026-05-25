"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  Check,
  Copy,
  RadioTower,
  RefreshCcw,
} from "lucide-react"

import { CustomProbeCard } from "@/components/custom-probe-card"
import {
  createProbeState,
  createProbingState,
  getAggregateProbeStatus,
  formatProbeTime,
  probeStatusMeta,
  requestRpcProbeSnapshot,
} from "@/components/easytier-probe-client"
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
import { type EasyTierProbeSnapshot } from "@/lib/easytier-node-probe/probe-types"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

export function RpcEndpointsCard() {
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null)
  const [probeSnapshot, setProbeSnapshot] = useState<EasyTierProbeSnapshot | null>(null)
  const [isProbeLoading, setIsProbeLoading] = useState(true)
  const [probeRunId, setProbeRunId] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const endpoints = probeSnapshot?.endpoints ?? []
  const serviceHost = probeSnapshot?.service.host ?? "加载中"
  const currentProbeStates = endpoints.map(({ protocol, result, url }) => {
    return isProbeLoading ? createProbingState(url, protocol) : createProbeState(result)
  })
  const aggregateStatus = isProbeLoading
    ? "probing"
    : getAggregateProbeStatus(currentProbeStates)
  const aggregateMeta = probeStatusMeta[aggregateStatus]
  const AggregateIcon = aggregateMeta.icon
  const isProbing = isProbeLoading || aggregateStatus === "probing"
  const lastProbeLabel = probeSnapshot?.checkedAt
    ? formatProbeTime(probeSnapshot.checkedAt)
    : "检测中"

  const runProbe = useCallback(() => {
    setIsProbeLoading(true)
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

    requestRpcProbeSnapshot().then((snapshot) => {
      if (!active) {
        return
      }

      setProbeSnapshot(snapshot)
      setIsProbeLoading(false)
    })

    return () => {
      active = false
    }
  }, [probeRunId])

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (reducedMotion) {
        return
      }

      gsap.from("[data-main-card]", {
        y: 18,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out",
        clearProps: "transform,opacity",
      })

      gsap.from("[data-custom-card]", {
        y: 20,
        opacity: 0,
        duration: 0.55,
        delay: 0.18,
        ease: "power3.out",
        clearProps: "transform,opacity",
      })

      gsap.from("[data-endpoint-row]", {
        y: 12,
        opacity: 0,
        duration: 0.45,
        delay: 0.15,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform,opacity",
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
      <div className="mx-auto flex max-w-4xl flex-col gap-5">
        <Card
          data-main-card
          className="industrial-panel industrial-panel-lift industrial-screws relative gap-0 overflow-hidden rounded-3xl border-0 bg-transparent py-0 text-foreground"
        >
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-white/80" />
          <div className="absolute right-8 top-6 hidden gap-1.5 sm:flex" aria-hidden="true">
            <span className="industrial-vent" />
            <span className="industrial-vent" />
            <span className="industrial-vent" />
          </div>

          <CardHeader className="relative z-10 gap-4 p-5 sm:p-7">
            <div className="flex min-w-0 items-start gap-4">
              <div className="relative flex size-14 shrink-0 items-center justify-center rounded-full border border-white/70 bg-background text-[#ff4757] shadow-[var(--shadow-floating)]">
                <RadioTower className="size-6" />
                <span
                  data-status-dot
                  className={cn("industrial-led absolute -right-0.5 -top-0.5 size-3", aggregateMeta.dotClassName)}
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-2xl font-bold text-[#2d3436] drop-shadow-[0_1px_0_#ffffff] sm:text-3xl">
                    RPC 接入面板
                  </CardTitle>
                  <Badge
                    className={cn(
                      "h-7 gap-1 rounded-md px-2.5 font-mono text-xs font-bold uppercase shadow-[var(--shadow-sharp)]",
                      aggregateMeta.badgeClassName
                    )}
                    variant="outline"
                  >
                    <AggregateIcon className={cn("size-3.5", isProbing && "animate-spin")} />
                    {aggregateMeta.label}
                  </Badge>
                </div>
                <CardDescription className="mt-1 max-w-md text-muted-foreground">
                  固定 RPC 入口由 API 下发，前端只负责读取快照、显示状态并提供复制操作。
                </CardDescription>
              </div>
            </div>

            <CardAction className="self-center">
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                className="industrial-button-secondary size-12 rounded-xl p-0"
                title="重新探测"
                aria-label="重新探测 RPC 状态"
                disabled={isProbing}
                onClick={runProbe}
              >
                <RefreshCcw className={cn("size-5", isProbing && "animate-spin")} />
              </Button>
            </CardAction>
          </CardHeader>

          <CardContent className="relative z-10 p-5 pt-0 sm:p-7 sm:pt-0">
            <div className="mb-1 rounded-[22px] bg-[#d1d9e6] p-2 shadow-[var(--shadow-recessed)]">
              <div className="industrial-screen rounded-2xl p-3 sm:p-4">
                <div className="mb-4 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#ff4757] shadow-[0_0_10px_rgba(255,71,87,0.72)]" />
                    <span className="size-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.7)]" />
                    <span className="size-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.75)]" />
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="industrial-label text-slate-400">上次 {lastProbeLabel}</span>
                    <span className="font-mono text-xs uppercase tracking-[0.08em] text-slate-200/80">
                      {serviceHost}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {endpoints.length === 0 ? (
                    <div
                      data-endpoint-row
                      className="rounded-xl border border-dashed border-white/15 bg-white/[0.05] px-3 py-4 text-sm text-slate-300 sm:px-4"
                    >
                      {isProbeLoading
                        ? "正在从 API 获取 RPC 接入地址与实时状态。"
                        : "RPC 接入地址暂不可用，请稍后重新探测。"}
                    </div>
                  ) : endpoints.map(({ id, label, protocol, result, url }) => {
                    const copied = copiedTarget === id
                    const probeState = isProbeLoading
                      ? createProbingState(url, protocol)
                      : createProbeState(result)
                    const stateMeta = probeStatusMeta[probeState.status]
                    const StateIcon = stateMeta.icon
                    const latencyLabel =
                      probeState.latencyMs === null ? "--" : `${probeState.latencyMs}ms`

                    return (
                      <div
                        key={id}
                        data-endpoint-row
                        className="group/endpoint relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.05] px-3 py-3 text-slate-100 transition-[background,border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.08] sm:px-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <Badge
                              variant="outline"
                              className={cn(
                                "h-7 shrink-0 rounded-md border-white/15 bg-white/10 px-2.5 font-mono text-xs font-bold uppercase text-slate-100",
                                protocol === "wss" && "border-emerald-400/35 bg-emerald-400/15 text-emerald-100"
                              )}
                            >
                              {label}
                            </Badge>
                            <code className="min-w-0 break-all font-mono text-sm text-slate-50 sm:text-base">
                              {url}
                            </code>
                          </div>
                          <div className="flex shrink-0 items-center justify-end gap-2 self-end sm:self-auto">
                            <Badge
                              className={cn(
                                "h-7 gap-1 rounded-md px-2.5 font-mono text-xs font-bold uppercase",
                                stateMeta.badgeClassName
                              )}
                              variant="outline"
                            >
                              <StateIcon className={cn("size-3.5", probeState.status === "probing" && "animate-spin")} />
                              {stateMeta.label}
                            </Badge>
                            <span className="w-14 text-right font-mono text-xs text-slate-300">
                              {latencyLabel}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              className="industrial-button-secondary size-10 !min-h-10 rounded-lg p-0"
                              title={`复制 ${protocol} 地址`}
                              aria-label={`复制 ${protocol} 地址`}
                              onClick={() => copyEndpoint(url, id)}
                            >
                              {copied ? <Check className="size-4 text-emerald-700" /> : <Copy className="size-4" />}
                            </Button>
                          </div>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className={cn("min-w-0", stateMeta.textClassName)}>{probeState.reason}</span>
                          {probeState.checkedAt ? (
                            <time className="text-slate-400" dateTime={new Date(probeState.checkedAt).toISOString()}>
                              检测 {formatProbeTime(probeState.checkedAt)}
                            </time>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <CustomProbeCard customProbe={probeSnapshot?.customProbe} />
      </div>
    </div>
  )
}
