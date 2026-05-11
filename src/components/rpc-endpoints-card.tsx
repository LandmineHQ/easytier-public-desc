"use client"

import {
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import Lottie from "lottie-react"
import {
  Activity,
  Check,
  Copy,
  RadioTower,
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
import networkSignalAnimation from "@/assets/animations/network-signal.json"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

const rpcProtocols = ["ws", "wss"]
const rpcHost = "rpc.landmine.top"
const rpcPort = "443"

export function RpcEndpointsCard() {
  const [showPort, setShowPort] = useState(true)
  const [copiedProtocol, setCopiedProtocol] = useState<string | null>(null)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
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

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current)
      }
    }
  }, [])

  useGSAP(
    () => {
      reducedMotionRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      setPrefersReducedMotion(reducedMotionRef.current)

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
        className="relative mx-auto max-w-4xl rounded-lg p-px shadow-[0_28px_90px_rgba(8,145,178,0.24)] will-change-transform"
        style={
          {
            transformStyle: "preserve-3d",
          } as CSSProperties
        }
      >
        <div
          data-border-line
          className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(34,211,238,0.72),rgba(52,211,153,0.62),rgba(125,211,252,0.34),rgba(34,211,238,0.72))] bg-[length:200%_100%]"
        />

        <Card className="relative overflow-hidden rounded-[7px] border-0 bg-[#071827]/95 py-0 text-slate-100 shadow-none backdrop-blur-xl">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(34,211,238,0.16),transparent)]" />
          <div className="pointer-events-none absolute -right-24 -top-24 size-52 rounded-full bg-cyan-300/10 blur-3xl" />
          <CardHeader className="relative gap-4 p-5 sm:p-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-lg border border-cyan-300/25 bg-cyan-300/10 text-cyan-200 shadow-[0_0_30px_rgba(34,211,238,0.18)]">
                <RadioTower className="size-5" />
                <span
                  data-status-dot
                  className="absolute -right-1 -top-1 size-3 rounded-full bg-emerald-300"
                />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-xl font-semibold text-white sm:text-2xl">
                    RPC 接入面板
                  </CardTitle>
                  <Badge className="gap-1 border-emerald-300/25 bg-emerald-300/10 text-emerald-200" variant="outline">
                    <Activity className="size-3" />
                    Online
                  </Badge>
                </div>
                <CardDescription className="mt-1 text-slate-400">
                  将下列 RPC 地址填入 EasyTier 配置，建立节点打洞通道。
                </CardDescription>
              </div>
            </div>

            <CardAction>
              <label className="flex items-center gap-2 rounded-lg border border-cyan-300/15 bg-slate-950/50 py-1.5 pl-1.5 pr-3 text-sm text-slate-300 shadow-[0_12px_30px_rgba(2,8,23,0.25)]">
                <span
                  className="pointer-events-none hidden size-10 overflow-hidden rounded-md border border-cyan-300/15 bg-cyan-300/10 sm:block"
                  aria-hidden="true"
                >
                  <Lottie
                    animationData={networkSignalAnimation}
                    loop={!prefersReducedMotion}
                    autoplay={!prefersReducedMotion}
                    className="size-full scale-125"
                    rendererSettings={{ preserveAspectRatio: "xMidYMid meet" }}
                  />
                </span>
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
            <div className="mb-4 overflow-hidden rounded-lg border border-cyan-300/15 bg-[#020817]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <div className="flex items-center justify-between border-b border-cyan-300/10 px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-red-400" />
                  <span className="size-2 rounded-full bg-amber-300" />
                  <span className="size-2 rounded-full bg-emerald-400" />
                </div>
                <span className="font-mono text-xs uppercase tracking-[0.12em] text-cyan-100/45">{rpcHost}</span>
              </div>

              <div className="space-y-3 p-3 sm:p-4">
                {endpoints.map(({ protocol, endpoint }) => {
                  const copied = copiedProtocol === protocol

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
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          className="self-end border-cyan-300/15 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300/15 sm:self-auto"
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
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
