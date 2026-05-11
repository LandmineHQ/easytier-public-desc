"use client"

import {
  type CSSProperties,
  type PointerEvent,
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
  RadioTower,
  Route,
  Server,
  ShieldCheck,
  Zap,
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
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

const rpcProtocols = ["ws", "wss"]
const rpcHost = "rpc.landmine.top"
const rpcPort = "443"

const serviceFacts = [
  { label: "天翼云", icon: Server },
  { label: "免费", icon: Zap },
  { label: "仅打洞", icon: Route },
  { label: "不中转", icon: ShieldCheck },
]

export function RpcEndpointsCard() {
  const [showPort, setShowPort] = useState(true)
  const [copiedProtocol, setCopiedProtocol] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const reducedMotionRef = useRef(false)

  const endpoints = useMemo(
    () =>
      rpcProtocols.map((protocol) => ({
        protocol,
        endpoint: `${protocol}://${rpcHost}${showPort ? `:${rpcPort}` : ""}/`,
      })),
    [showPort]
  )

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

      gsap.to("[data-border-line]", {
        backgroundPosition: "200% 0%",
        duration: 6,
        repeat: -1,
        ease: "none",
      })

      gsap.to("[data-signal-path]", {
        strokeDashoffset: -80,
        duration: 2.4,
        repeat: -1,
        ease: "none",
      })

      gsap.to("[data-status-dot]", {
        scale: 1.55,
        opacity: 0.28,
        duration: 1.2,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      })

      return () => {
        if (resetTimerRef.current) {
          clearTimeout(resetTimerRef.current)
        }
      }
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
      rotateX: (0.5 - y) * 2.5,
      rotateY: (x - 0.5) * 3.5,
      y: -2,
      duration: 0.35,
      ease: "power2.out",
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
      duration: 0.5,
      ease: "power3.out",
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
        className="relative rounded-lg p-px shadow-[0_24px_70px_rgba(15,23,42,0.14)] will-change-transform"
        style={
          {
            transformStyle: "preserve-3d",
          } as CSSProperties
        }
      >
        <div
          data-border-line
          className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(16,185,129,0.75),rgba(14,165,233,0.58),rgba(245,158,11,0.36),rgba(16,185,129,0.75))] bg-[length:200%_100%]"
        />

        <Card className="relative overflow-hidden rounded-[7px] border-0 bg-white/95 py-0 text-slate-950 shadow-none backdrop-blur">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(16,185,129,0.12),transparent)]" />
          <CardHeader className="relative gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                <RadioTower className="size-5" />
                <span
                  data-status-dot
                  className="absolute -right-1 -top-1 size-3 rounded-full bg-emerald-400"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl font-semibold text-slate-950 sm:text-2xl">
                    连接地址
                  </CardTitle>
                  <Badge className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-700" variant="outline">
                    <Activity className="size-3" />
                    可用
                  </Badge>
                </div>
                <CardDescription className="mt-1 text-slate-600">
                  将下列 RPC 地址填入 EasyTier 配置。
                </CardDescription>
              </div>
            </div>

            <CardAction>
              <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white/80 px-3 py-2 text-sm text-slate-600 shadow-sm">
                <span className="whitespace-nowrap">显示端口</span>
                <Switch
                  size="sm"
                  checked={showPort}
                  onCheckedChange={setShowPort}
                  aria-label="显示端口"
                />
              </label>
            </CardAction>
          </CardHeader>

          <CardContent className="relative p-5 pt-0 sm:p-6 sm:pt-0">
            <div className="mb-4 overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-red-400" />
                  <span className="size-2 rounded-full bg-amber-300" />
                  <span className="size-2 rounded-full bg-emerald-400" />
                </div>
                <span className="text-xs text-slate-400">{rpcHost}</span>
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                {endpoints.map(({ protocol, endpoint }) => {
                  const copied = copiedProtocol === protocol

                  return (
                    <div
                      key={protocol}
                      data-endpoint-row
                      className="group/endpoint relative overflow-hidden rounded-lg border border-white/10 bg-white/[0.04] px-3 py-3 text-slate-100 transition-colors hover:border-emerald-300/50 hover:bg-white/[0.07] sm:px-4"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "h-6 shrink-0 border-white/10 bg-white/10 text-slate-200 uppercase",
                              protocol === "wss" && "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                            )}
                          >
                            {protocol}
                          </Badge>
                          <code className="min-w-0 break-all font-mono text-sm text-slate-50 sm:text-base">
                            {endpoint}
                          </code>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          className="self-end border-white/10 bg-white/10 text-slate-100 hover:bg-white/15 sm:self-auto"
                          title={`复制 ${protocol} 地址`}
                          aria-label={`复制 ${protocol} 地址`}
                          onClick={() => copyEndpoint(endpoint, protocol)}
                        >
                          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-4">
              {serviceFacts.map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                >
                  <Icon className="size-3.5 text-sky-600" />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </CardContent>

          <svg
            className="pointer-events-none absolute right-4 top-5 hidden h-20 w-36 text-emerald-500/35 sm:block"
            viewBox="0 0 160 84"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 42H44C55 42 56 18 69 18H158"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="8 10"
              data-signal-path
            />
            <path
              d="M2 42H52C65 42 66 66 80 66H158"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeDasharray="8 10"
              data-signal-path
            />
          </svg>
        </Card>
      </div>
    </div>
  )
}
