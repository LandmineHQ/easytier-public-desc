"use client"

import { useRef } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import {
  Gauge,
  PlugZap,
  RadioTower,
  ShieldCheck,
} from "lucide-react"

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
}

export function ServiceIntroSplash({ className }: ServiceIntroSplashProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const meterRef = useRef<HTMLDivElement>(null)
  const progressTextRef = useRef<HTMLSpanElement>(null)
  const carriageRef = useRef<HTMLDivElement>(null)
  const gaugeNeedleRef = useRef<HTMLDivElement>(null)
  const scannerRef = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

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

      gsap.to(carriageRef.current, {
        xPercent: 122,
        duration: 1.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      })

      gsap.to(gaugeNeedleRef.current, {
        rotate: 28,
        duration: 0.9,
        repeat: -1,
        yoyo: true,
        transformOrigin: "50% 88%",
        ease: "sine.inOut",
      })

      gsap.to(scannerRef.current, {
        xPercent: 360,
        duration: 1.3,
        repeat: -1,
        ease: "none",
      })

      gsap.to("[data-loader-piston]", {
        y: -8,
        duration: 0.45,
        repeat: -1,
        yoyo: true,
        stagger: 0.12,
        ease: "power2.inOut",
      })

      gsap.to("[data-loader-tooth]", {
        opacity: 0.28,
        duration: 0.36,
        repeat: -1,
        yoyo: true,
        stagger: 0.06,
        ease: "sine.inOut",
      })
    },
    { scope: rootRef }
  )

  return (
    <Card
      ref={rootRef}
      className={cn(
        "industrial-panel industrial-screws relative w-full max-w-2xl overflow-hidden rounded-3xl border-0 bg-transparent py-0 text-center",
        className
      )}
      aria-busy="true"
    >
      <CardContent className="relative z-10 space-y-7 px-6 py-8 sm:px-10 sm:py-12">
        <div className="mx-auto flex w-fit items-center gap-3">
          <span className="industrial-led animate-pulse bg-emerald-500 text-emerald-500" />
          <p className="industrial-label text-muted-foreground">
            System operational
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

        <div className="industrial-recessed rounded-2xl p-3 text-left">
          <div className="grid gap-4 sm:grid-cols-[0.72fr_1.28fr] sm:items-stretch">
            <div className="industrial-screen flex min-h-32 flex-col justify-between rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="industrial-label text-slate-300">RPC BUS</span>
                <span className="industrial-led bg-[#ff4757] text-[#ff4757]" />
              </div>

              <div className="mx-auto grid size-20 place-items-center rounded-full border border-white/10 bg-white/[0.04] shadow-[inset_4px_4px_10px_rgba(0,0,0,0.35)]">
                <div className="relative size-14 rounded-full border border-slate-400/25">
                  <span className="absolute left-1/2 top-2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-emerald-300 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                  <span className="absolute bottom-2 left-2 h-1 w-1 rounded-full bg-slate-500" />
                  <span className="absolute bottom-2 right-2 h-1 w-1 rounded-full bg-slate-500" />
                  <div
                    ref={gaugeNeedleRef}
                    className="absolute bottom-3 left-1/2 h-8 w-0.5 -translate-x-1/2 rounded-full bg-[#ff4757] shadow-[0_0_8px_rgba(255,71,87,0.65)]"
                  />
                  <span className="absolute bottom-2 left-1/2 size-2 -translate-x-1/2 rounded-full bg-slate-200" />
                </div>
              </div>

              <div className="flex items-end justify-center gap-2">
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    data-loader-piston
                    className="h-5 w-2 rounded-full bg-slate-300/70 shadow-[0_0_8px_rgba(226,232,240,0.32)]"
                  />
                ))}
              </div>
            </div>

            <div className="flex min-h-32 flex-col justify-between rounded-xl bg-[#f0f2f5]/70 p-4 shadow-[var(--shadow-sharp)]">
              <div className="flex items-center justify-between gap-3">
                <span className="industrial-label text-muted-foreground">SNAPSHOT SYNC</span>
                <span
                  ref={progressTextRef}
                  className="font-mono text-sm font-bold text-[#2d3436] drop-shadow-[0_1px_0_#ffffff]"
                >
                  0%
                </span>
              </div>

              <div className="space-y-3">
                <div className="relative h-5 overflow-hidden rounded-full bg-[#d1d9e6] shadow-[var(--shadow-recessed)]">
                  <div
                    ref={meterRef}
                    className="absolute inset-y-1 left-1 w-[calc(100%-0.5rem)] rounded-full bg-[#ff4757] shadow-[var(--shadow-accent)]"
                  />
                  <div
                    ref={scannerRef}
                    className="absolute inset-y-0 left-0 w-10 -translate-x-full bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.72),transparent)]"
                  />
                </div>

                <div className="relative h-8 overflow-hidden rounded-lg bg-[#d1d9e6] shadow-[var(--shadow-recessed)]">
                  <div className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[#a3b1c6]/60" />
                  <div
                    ref={carriageRef}
                    className="absolute left-3 top-1/2 size-4 -translate-y-1/2 rounded-full bg-[#ff4757] shadow-[0_0_12px_rgba(255,71,87,0.72)]"
                  />
                </div>

                <div className="grid grid-cols-12 gap-1">
                  {Array.from({ length: 12 }).map((_, index) => (
                    <span
                      key={index}
                      data-loader-tooth
                      className="h-2 rounded-sm bg-[#a3b1c6] shadow-[inset_1px_1px_1px_rgba(45,52,54,0.2)]"
                    />
                  ))}
                </div>
              </div>
            </div>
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
