"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useGSAP } from "@gsap/react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import {
  ArrowDown,
  Gauge,
} from "lucide-react"

import { CustomProbeCard } from "@/components/custom-probe-card"
import {
  getProbeSnapshotErrorMessage,
  requestRpcProbeSnapshot,
} from "@/components/easytier-probe-client"
import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"
import { ServiceIntroSplash } from "@/components/service-intro-splash"
import { Badge } from "@/components/ui/badge"
import { type EasyTierProbeSnapshot } from "@/lib/easytier-node-probe/probe-types"

gsap.registerPlugin(useGSAP, ScrollTrigger)

const splashMinimumMs = 3000

function waitForSplashMinimum() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, splashMinimumMs)
  })
}

export function ProbePageFlow() {
  const [probeSnapshot, setProbeSnapshot] = useState<EasyTierProbeSnapshot | null>(null)
  const [probeFailureMessage, setProbeFailureMessage] = useState<string | null>(null)
  const [isProbeLoading, setIsProbeLoading] = useState(true)
  const scrollRootRef = useRef<HTMLElement>(null)
  const requestIdRef = useRef(0)

  const refreshProbeSnapshot = useCallback(async () => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    setIsProbeLoading(true)
    setProbeFailureMessage(null)

    try {
      const snapshot = await requestRpcProbeSnapshot()

      if (requestIdRef.current !== requestId) {
        return
      }

      setProbeSnapshot(snapshot)
      setProbeFailureMessage(null)
      setIsProbeLoading(false)
    } catch (error) {
      if (requestIdRef.current !== requestId) {
        return
      }

      setProbeFailureMessage(getProbeSnapshotErrorMessage(error))
      setIsProbeLoading(false)
    }
  }, [])

  useEffect(() => {
    const requestId = requestIdRef.current + 1
    requestIdRef.current = requestId
    let active = true
    const snapshotRequest = requestRpcProbeSnapshot().then(
      (snapshot) => ({ ok: true as const, snapshot }),
      (error) => ({ ok: false as const, error })
    )

    Promise.all([
      snapshotRequest,
      waitForSplashMinimum(),
    ]).then(([result]) => {
      if (!active || requestIdRef.current !== requestId) {
        return
      }

      if (!result.ok) {
        setProbeFailureMessage(getProbeSnapshotErrorMessage(result.error))
        setIsProbeLoading(false)
        return
      }

      setProbeSnapshot(result.snapshot)
      setProbeFailureMessage(null)
      setIsProbeLoading(false)
    })

    return () => {
      active = false
      requestIdRef.current += 1
    }
  }, [])

  useGSAP(
    () => {
      const scrollRoot = scrollRootRef.current
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches

      if (!scrollRoot || !probeSnapshot || reducedMotion) {
        return
      }

      gsap.from("[data-rpc-stage]", {
        y: 28,
        opacity: 0,
        duration: 0.7,
        ease: "power3.out",
        clearProps: "transform,opacity",
      })

      gsap.to("[data-rpc-stage]", {
        yPercent: -6,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-rpc-section]",
          scroller: scrollRoot,
          start: "top top",
          end: "bottom top",
          scrub: 0.8,
        },
      })

      gsap.from("[data-custom-stage]", {
        y: 72,
        opacity: 0,
        duration: 0.75,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: "[data-custom-section]",
          scroller: scrollRoot,
          start: "top 72%",
          toggleActions: "play none none reverse",
        },
      })

      gsap.to("[data-parallax-rail]", {
        yPercent: 32,
        ease: "none",
        scrollTrigger: {
          trigger: "[data-rpc-section]",
          scroller: scrollRoot,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      })
    },
    {
      scope: scrollRootRef,
      dependencies: [probeSnapshot],
      revertOnUpdate: true,
    }
  )

  if (!probeSnapshot) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-8 text-foreground sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(74,85,104,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(74,85,104,0.1)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:linear-gradient(to_bottom,black,black_76%,transparent)]" />
        <ServiceIntroSplash
          className="relative z-10"
          failureMessage={probeFailureMessage}
        />
      </main>
    )
  }

  return (
    <main
      ref={scrollRootRef}
      className="relative h-screen overflow-y-auto scroll-smooth bg-background text-foreground snap-y snap-mandatory"
    >
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,rgba(74,85,104,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(74,85,104,0.1)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:linear-gradient(to_bottom,black,black_78%,transparent)]" />

      <section
        data-rpc-section
        className="relative flex min-h-screen snap-start snap-always items-center px-4 py-8 sm:px-6 lg:px-8"
      >
        <div
          data-parallax-rail
          className="pointer-events-none absolute left-6 top-16 hidden h-44 w-3 rounded-full bg-[#d1d9e6] shadow-[inset_2px_2px_4px_rgba(45,52,54,0.16),inset_-2px_-2px_4px_rgba(255,255,255,0.82)] lg:block"
        />

        <div data-rpc-stage className="relative z-10 mx-auto w-full max-w-5xl">
          <RpcEndpointsCard
            probeSnapshot={probeSnapshot}
            isProbeLoading={isProbeLoading}
            onRefresh={refreshProbeSnapshot}
          />

          <div className="mx-auto mt-5 flex max-w-4xl flex-wrap items-center justify-center gap-3">
            <Badge
              variant="outline"
              className="industrial-button-secondary h-12 gap-2 rounded-xl px-5 font-mono text-xs font-bold uppercase"
            >
              <Gauge className="size-4 text-[#ff4757]" />
              PORT 443
            </Badge>

            <ServiceDetailsDrawer />
          </div>

          <div className="mx-auto mt-6 flex w-fit items-center gap-2 text-muted-foreground">
            <span className="industrial-label">自定义检测</span>
            <ArrowDown className="size-4 animate-bounce text-[#ff4757]" />
          </div>
        </div>
      </section>

      <section
        data-custom-section
        className="relative flex min-h-screen snap-start snap-always items-center px-4 py-8 sm:px-6 lg:px-8"
      >
        <div data-custom-stage className="relative z-10 mx-auto w-full max-w-4xl">
          <CustomProbeCard customProbe={probeSnapshot.customProbe} />
        </div>
      </section>
    </main>
  )
}
