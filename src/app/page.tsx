import {
  Activity,
  Cpu,
  Gauge,
  PlugZap,
  RadioTower,
  ShieldCheck,
} from "lucide-react"

import { HomepageNotices } from "@/components/homepage-notices"
import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"
import { Badge } from "@/components/ui/badge"

const titleTags = [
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

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <section className="relative min-h-screen px-4 py-8 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(74,85,104,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(74,85,104,0.1)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:linear-gradient(to_bottom,black,black_72%,transparent)]" />

        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-6xl flex-col justify-center gap-8 py-8">
          <div className="grid items-center gap-8 lg:grid-cols-[0.82fr_1.18fr] xl:gap-10">
            <div className="space-y-6">
              <div className="space-y-5">
                <div className="flex items-center gap-3">
                  <span className="industrial-led bg-emerald-500 text-emerald-500" />
                  <p className="industrial-label text-muted-foreground">
                    System operational
                  </p>
                </div>

                <div className="space-y-4">
                  <h1 className="max-w-[11ch] text-5xl font-extrabold leading-[1.02] text-[#2d3436] drop-shadow-[0_1px_0_#ffffff] sm:text-6xl lg:text-7xl">
                    EasyTier 公共打洞服务
                  </h1>
                  <p className="max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
                    中央接入节点仅提供打洞能力。地址、端口和实时可达性集中在右侧控制面板，便于直接复制到客户端配置中。
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {titleTags.map(({ label, icon: Icon, className }) => (
                  <Badge
                    key={label}
                    variant="outline"
                    className={`${className} h-7 gap-1.5 rounded-md px-2.5 font-mono text-xs font-bold uppercase shadow-[var(--shadow-sharp)]`}
                  >
                    <Icon className="size-3.5" />
                    {label}
                  </Badge>
                ))}
              </div>

              <div className="grid gap-4">
                <HomepageNotices />
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <ServiceDetailsDrawer />
                  <div className="hidden flex-1 items-center gap-3 sm:flex">
                    <span className="industrial-pipe flex-1" />
                    <Cpu className="size-5 text-muted-foreground" />
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="pointer-events-none absolute -left-6 top-10 hidden h-28 w-3 rounded-full bg-[#d1d9e6] shadow-[inset_2px_2px_4px_rgba(45,52,54,0.16),inset_-2px_-2px_4px_rgba(255,255,255,0.82)] lg:block" />
              <div className="pointer-events-none absolute -right-3 bottom-16 hidden items-center gap-2 lg:flex">
                <Activity className="size-4 text-[#ff4757]" />
                <span className="industrial-label text-muted-foreground">live probe</span>
              </div>
              <RpcEndpointsCard />
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
