import { Cloud, RadioTower, ShieldCheck, Waypoints } from "lucide-react"

import { AmbientNetworkBackground } from "@/components/ambient-network-background"
import { HomepageNotices } from "@/components/homepage-notices"
import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"
import { Badge } from "@/components/ui/badge"

const titleTags = [
  {
    label: "公共 RPC",
    icon: RadioTower,
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    label: "仅打洞",
    icon: Waypoints,
    className: "border-sky-200 bg-sky-50 text-sky-700",
  },
  {
    label: "不中转",
    icon: ShieldCheck,
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  {
    label: "天翼云",
    icon: Cloud,
    className: "border-violet-200 bg-violet-50 text-violet-700",
  },
]

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[linear-gradient(180deg,#f8fafc_0%,#f5fff9_52%,#f7fbff_100%)] text-foreground">
      <section className="relative flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.055)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.055)_1px,transparent_1px)] bg-[size:46px_46px] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]" />
        <AmbientNetworkBackground />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />

        <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-7">
          <div className="w-full text-center">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-700">
              Public RPC Service
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {titleTags.map(({ label, icon: Icon, className }) => (
                <Badge key={label} variant="outline" className={className}>
                  <Icon className="size-3" />
                  {label}
                </Badge>
              ))}
            </div>
            <h1 className="mt-4 text-3xl font-semibold tracking-normal text-slate-950 sm:text-4xl">
              <span className="bg-gradient-to-r from-slate-950 via-emerald-800 to-sky-800 bg-clip-text text-transparent">
                EasyTier 公共打洞服务
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-600">
              连接地址是首要信息。服务仅提供打洞，不提供中转。
            </p>
          </div>

          <RpcEndpointsCard />

          <HomepageNotices />

          <ServiceDetailsDrawer />
        </div>
      </section>
    </main>
  )
}
