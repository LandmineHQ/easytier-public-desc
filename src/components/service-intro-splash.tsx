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
  return (
    <Card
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

        <div className="mx-auto flex max-w-xs items-center gap-2" aria-hidden="true">
          <span className="industrial-pipe flex-1" />
          <span className="size-2 rounded-full bg-[#ff4757] shadow-[0_0_10px_rgba(255,71,87,0.62)]" />
          <span className="industrial-pipe flex-1" />
        </div>
      </CardContent>
    </Card>
  )
}
