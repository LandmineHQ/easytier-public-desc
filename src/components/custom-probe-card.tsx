"use client"

import { useCallback, useRef, useState } from "react"
import { Activity, Check, Copy, LoaderCircle } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  createProbeApiErrorResult,
  createProbeState,
  createProbingState,
  formatProbeTime,
  getEndpointProbeKey,
  getProbeProtocol,
  probeStatusMeta,
  requestProbeResults,
  type EndpointProbeState,
} from "@/components/easytier-probe-client"
import { cn } from "@/lib/utils"

export function CustomProbeCard() {
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null)
  const [customProbeUrl, setCustomProbeUrl] = useState("")
  const [customProbeState, setCustomProbeState] = useState<EndpointProbeState | null>(null)
  const [isCustomProbing, setIsCustomProbing] = useState(false)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const customProbeKey = customProbeState ? getEndpointProbeKey(customProbeState.url) : null
  const customProbeMeta = customProbeState ? probeStatusMeta[customProbeState.status] : null
  const CustomProbeIcon = customProbeMeta?.icon ?? Activity

  const runCustomProbe = useCallback(async () => {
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
  }, [customProbeUrl])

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
          <div className="space-y-3">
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
                type="button"
                className="h-11 shrink-0 bg-cyan-300/14 text-cyan-100 hover:bg-cyan-300/18 lg:min-w-32"
                disabled={isCustomProbing || !customProbeUrl.trim()}
                onClick={runCustomProbe}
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
          </div>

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
  )
}
