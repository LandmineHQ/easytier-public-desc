"use client"

import { useRef } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  Cog,
  Gauge,
  PlugZap,
  RadioTower,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

gsap.registerPlugin(useGSAP)

const introTags = [
  {
    label: "PUBLIC RPC",
    icon: RadioTower,
    className: "border-white/70 bg-[#e0e5ec] text-[#2d3436]",
  },
  {
    label: "PUNCHING ONLY",
    icon: PlugZap,
    className: "border-emerald-500/30 bg-emerald-100 text-emerald-800",
  },
  {
    label: "NO RELAY",
    icon: ShieldCheck,
    className: "border-[#ff4757]/35 bg-[#ff4757]/10 text-[#9f1f2d]",
  },
  {
    label: "443",
    icon: Gauge,
    className: "border-amber-500/35 bg-amber-100 text-amber-900",
  },
]

type ServiceIntroSplashProps = {
  className?: string
  failureMessage?: string | null
}

export function ServiceIntroSplash({
  className,
  failureMessage,
}: ServiceIntroSplashProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const gearRef = useRef<SVGSVGElement>(null)
  const meterRef = useRef<HTMLDivElement>(null)
  const progressTextRef = useRef<HTMLSpanElement>(null)
  const scannerRef = useRef<HTMLDivElement>(null)
  const hasFailed = Boolean(failureMessage)

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (hasFailed) {
        if (meterRef.current) {
          gsap.set(meterRef.current, { scaleX: 1, transformOrigin: "left center" })
        }

        if (progressTextRef.current) {
          progressTextRef.current.textContent = "ERR"
        }

        gsap.set(gearRef.current, {
          rotate: -12,
          transformOrigin: "50% 50%",
        })
        gsap.set(scannerRef.current, { opacity: 0, x: 0 })

        return
      }

      if (reducedMotion) {
        if (meterRef.current) {
          gsap.set(meterRef.current, { scaleX: 0.99, transformOrigin: "left center" })
        }

        if (progressTextRef.current) {
          progressTextRef.current.textContent = "99%"
        }

        return
      }

      const progress = { value: 0 }
      const setProgress = () => {
        const value = Math.min(progress.value, 99)

        if (meterRef.current) {
          gsap.set(meterRef.current, {
            scaleX: value / 100,
            transformOrigin: "left center",
          })
        }

        if (progressTextRef.current) {
          progressTextRef.current.textContent = `${Math.round(value)}%`
        }
      }

      gsap.set(meterRef.current, { scaleX: 0, transformOrigin: "left center" })

      gsap.timeline({ defaults: { onUpdate: setProgress } })
        .to(progress, { value: 64, duration: 0.75, ease: "power3.out" })
        .to(progress, { value: 89, duration: 0.9, ease: "power2.inOut" })
        .to(progress, { value: 99, duration: 0.95, ease: "power1.out" })

      gsap.to(gearRef.current, {
        rotate: 360,
        duration: 3.2,
        repeat: -1,
        transformOrigin: "50% 50%",
        ease: "none",
      })

      gsap.fromTo(scannerRef.current, {
        x: -56,
      }, {
        x: () => (meterRef.current?.offsetWidth ?? 0) + 56,
        duration: 1.3,
        repeat: -1,
        repeatRefresh: true,
        ease: "none",
      })
    },
    {
      scope: rootRef,
      dependencies: [hasFailed],
      revertOnUpdate: true,
    }
  )

  return (
    <Card
      ref={rootRef}
      className={cn(
        "industrial-panel industrial-screws relative w-full max-w-2xl overflow-hidden rounded-3xl border-0 bg-transparent py-0 text-center",
        className
      )}
      aria-busy={!hasFailed}
      aria-live={hasFailed ? "assertive" : "polite"}
    >
      <CardContent className="relative z-10 space-y-7 px-6 py-8 sm:px-10 sm:py-12">
        <div className="mx-auto flex w-fit items-center gap-3">
          <span
            className={cn(
              "industrial-led",
              hasFailed
                ? "bg-[#ff4757] text-[#ff4757]"
                : "animate-pulse bg-emerald-500 text-emerald-500"
            )}
          />
          <p className="industrial-label text-muted-foreground">
            {hasFailed ? "Snapshot fault" : "System operational"}
          </p>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl font-extrabold leading-tight text-[#2d3436] drop-shadow-[0_1px_0_#ffffff] sm:text-6xl">
            EasyTier 公共打洞服务
          </h1>
          <p className="mx-auto max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
            中央接入节点仅提供打洞能力。地址、端口和实时可达性集中在右侧控制面板，便于直接复制到客户端配置中。
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {introTags.map(({ label, icon: Icon, className: tagClassName }) => (
            <Badge
              key={label}
              variant="outline"
              className={cn(
                "h-7 gap-1.5 rounded-md px-2.5 font-mono text-xs font-bold uppercase shadow-[var(--shadow-sharp)]",
                tagClassName
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </Badge>
          ))}
        </div>

        <div className="industrial-recessed rounded-2xl p-4 text-left">
          <div className="mx-auto flex max-w-md flex-col items-center gap-5 rounded-xl bg-[#f0f2f5]/70 p-5 shadow-[var(--shadow-sharp)]">
            <div className="flex w-full items-center justify-between gap-3">
              <span className="industrial-label text-muted-foreground">
                {hasFailed ? "SNAPSHOT FAILED" : "SNAPSHOT SYNC"}
              </span>
              <span
                className={cn(
                  "industrial-led bg-[#ff4757] text-[#ff4757]",
                  !hasFailed && "animate-pulse"
                )}
              />
            </div>

            <div className="relative grid size-32 place-items-center rounded-full bg-[#d1d9e6] shadow-[var(--shadow-recessed)]">
              <Cog
                ref={gearRef}
                className={cn(
                  "absolute inset-2 size-28 drop-shadow-[0_1px_0_#ffffff]",
                  hasFailed ? "text-[#8f2733]" : "text-[#a3b1c6]"
                )}
                strokeWidth={1.35}
              />
              {hasFailed ? (
                <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                  <span className="absolute left-1/2 top-5 h-20 w-1 -translate-x-1/2 -rotate-[28deg] rounded-full bg-[#ff4757] shadow-[0_0_10px_rgba(255,71,87,0.58)]" />
                  <span className="absolute left-[58%] top-8 h-9 w-1 rotate-[38deg] rounded-full bg-[#ff4757]/90 shadow-[0_0_8px_rgba(255,71,87,0.48)]" />
                  <span className="absolute bottom-7 right-10 h-8 w-1 -rotate-[48deg] rounded-full bg-[#ff4757]/80 shadow-[0_0_8px_rgba(255,71,87,0.42)]" />
                </div>
              ) : null}
              <div className="relative z-10 grid size-16 place-items-center rounded-full bg-[#e0e5ec] shadow-[var(--shadow-floating)]">
                <span
                  ref={progressTextRef}
                  className="font-mono text-lg font-bold text-[#2d3436] drop-shadow-[0_1px_0_#ffffff]"
                >
                  0%
                </span>
              </div>
            </div>

            <div className="w-full space-y-2">
              <div className="relative h-5 overflow-hidden rounded-full bg-[#d1d9e6] shadow-[var(--shadow-recessed)]">
                <div
                  ref={meterRef}
                  className={cn(
                    "absolute inset-y-1 left-1 w-[calc(100%-0.5rem)] overflow-hidden rounded-full",
                    hasFailed
                      ? "bg-[#8f2733] shadow-[inset_3px_3px_6px_rgba(72,18,26,0.35),inset_-3px_-3px_6px_rgba(255,255,255,0.28)]"
                      : "bg-[#ff4757] shadow-[var(--shadow-accent)]"
                  )}
                >
                  <div
                    ref={scannerRef}
                    className={cn(
                      "absolute inset-y-0 left-0 w-14 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.72),transparent)]",
                      hasFailed && "opacity-0"
                    )}
                  />
                </div>
              </div>
              <div className="mx-auto h-1 w-28 rounded-full bg-[#a3b1c6]/70 shadow-[inset_1px_1px_2px_rgba(45,52,54,0.18)]" />
            </div>

            {hasFailed ? (
              <Alert
                variant="destructive"
                className="border-[#ff4757]/35 bg-[#e0e5ec] text-[#9f1f2d] shadow-[var(--shadow-recessed)]"
              >
                <TriangleAlert className="size-4" />
                <AlertTitle className="font-mono text-xs font-bold uppercase tracking-[0.08em]">
                  Snapshot 接口失败
                </AlertTitle>
                <AlertDescription className="break-words font-mono text-xs leading-5 text-[#4a5568]">
                  {failureMessage}
                </AlertDescription>
              </Alert>
            ) : null}
          </div>
        </div>

        <div className="mx-auto flex max-w-xs items-center gap-2" aria-hidden="true">
          <span className="industrial-pipe flex-1" />
          <span className="size-2 rounded-full bg-[#ff4757] shadow-[0_0_10px_rgba(255,71,87,0.62)]" />
          <span className="industrial-pipe flex-1" />
        </div>
      </CardContent>
    </Card>
  )
}
