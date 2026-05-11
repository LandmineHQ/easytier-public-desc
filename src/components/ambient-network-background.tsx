"use client"

import { useEffect, useState } from "react"
import Lottie from "lottie-react"

import ambientNetworkAnimation from "@/assets/animations/ambient-network.json"

export function AmbientNetworkBackground() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener("change", updatePreference)

    return () => mediaQuery.removeEventListener("change", updatePreference)
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 h-[min(88vw,42rem)] w-[min(88vw,42rem)] -translate-x-1/2 -translate-y-1/2 opacity-[0.075] saturate-[0.85] [mask-image:radial-gradient(circle,black_38%,transparent_76%)]">
        <Lottie
          animationData={ambientNetworkAnimation}
          loop={!prefersReducedMotion}
          autoplay={!prefersReducedMotion}
          className="size-full"
          rendererSettings={{ preserveAspectRatio: "xMidYMid meet" }}
        />
      </div>
    </div>
  )
}
