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
      <div className="absolute inset-[-12%] opacity-[0.08] saturate-[0.85] [mask-image:radial-gradient(circle_at_center,black_34%,transparent_78%)] [&_svg]:!h-full [&_svg]:!w-full">
        <Lottie
          animationData={ambientNetworkAnimation}
          loop={!prefersReducedMotion}
          autoplay={!prefersReducedMotion}
          className="size-full"
          rendererSettings={{ preserveAspectRatio: "xMidYMid slice" }}
        />
      </div>
    </div>
  )
}
