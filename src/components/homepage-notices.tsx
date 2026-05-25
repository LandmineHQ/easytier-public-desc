import { AlertTriangle, ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"

const notices = [
  {
    label: "PORT 443",
    text: "不是默认 11013",
    icon: AlertTriangle,
    className: "text-amber-900",
    iconClassName: "text-amber-600",
  },
  {
    label: "NO FOREIGN RELAY",
    text: "国外机器需禁用中转能力",
    icon: ShieldAlert,
    className: "text-[#9f1f2d]",
    iconClassName: "text-[#ff4757]",
  },
]

export function HomepageNotices() {
  return (
    <div
      className="industrial-recessed flex w-full flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-4 py-3 text-xs text-muted-foreground"
      aria-label="首页提醒"
    >
      {notices.map(({ label, text, icon: Icon, className, iconClassName }) => (
        <div
          key={label}
          className={cn("flex items-center gap-2 text-left", className)}
        >
          <Icon className={cn("size-3.5 shrink-0", iconClassName)} />
          <p className="leading-5">
            <span className="font-mono font-bold uppercase tracking-[0.08em]">{label}</span>
            <span className="mx-1.5 text-muted-foreground/60">/</span>
            <span className="text-muted-foreground">{text}</span>
          </p>
        </div>
      ))}
    </div>
  )
}
