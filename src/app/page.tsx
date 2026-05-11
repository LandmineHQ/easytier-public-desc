import { Cloud, RadioTower, ShieldCheck, Waypoints } from "lucide-react"

import { NetworkTopologyLayer } from "@/components/network-topology-layer"
import { AmbientNetworkBackground } from "@/components/ambient-network-background"
import { HomepageNotices } from "@/components/homepage-notices"
import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"
import { Badge } from "@/components/ui/badge"

const titleTags = [
  {
    label: "PUBLIC RPC",
    icon: RadioTower,
    className: "border-cyan-300/25 bg-cyan-300/10 text-cyan-100",
  },
  {
    label: "PUNCHING ONLY",
    icon: Waypoints,
    className: "border-emerald-300/25 bg-emerald-300/10 text-emerald-100",
  },
  {
    label: "NO RELAY",
    icon: ShieldCheck,
    className: "border-rose-300/25 bg-rose-300/10 text-rose-100",
  },
  {
    label: "443",
    icon: Cloud,
    className: "border-amber-300/25 bg-amber-300/10 text-amber-100",
  },
]

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#06111f] text-slate-100">
      <section className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(20,184,166,0.22),transparent_34%),radial-gradient(circle_at_20%_68%,rgba(56,189,248,0.13),transparent_28%),linear-gradient(180deg,#06111f_0%,#081827_56%,#04101d_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(125,211,252,0.075)_1px,transparent_1px),linear-gradient(to_bottom,rgba(125,211,252,0.055)_1px,transparent_1px)] bg-[size:52px_52px] [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_84%,transparent)]" />
        <AmbientNetworkBackground />
        <NetworkTopologyLayer />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/55 to-transparent" />

        <div className="relative z-10 flex w-full max-w-5xl flex-col items-center gap-6">
          <div className="w-full text-center">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-200/75">
              EasyTier Public Punching Node
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {titleTags.map(({ label, icon: Icon, className }) => (
                <Badge key={label} variant="outline" className={className}>
                  <Icon className="size-3" />
                  {label}
                </Badge>
              ))}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-normal text-white sm:text-4xl">
              <span className="bg-gradient-to-r from-white via-cyan-100 to-emerald-200 bg-clip-text text-transparent">
                EasyTier 公共打洞服务
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-300/75">
              中央接入节点仅提供打洞能力，连接地址保持为首要信息。
            </p>
          </div>

          <div className="relative w-full">
            <div className="pointer-events-none absolute left-2 top-1/2 hidden -translate-y-1/2 lg:block">
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-cyan-100/45">
                <span className="size-2 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(103,232,249,0.8)]" />
                Local Node
              </div>
            </div>
            <div className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 lg:block">
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.14em] text-emerald-100/45">
                Remote Peer
                <span className="size-2 rounded-full bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.8)]" />
              </div>
            </div>
            <RpcEndpointsCard />
          </div>

          <HomepageNotices />

          <ServiceDetailsDrawer />
        </div>
      </section>
    </main>
  )
}
