import { AlertTriangle, ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"

const notices = [
  {
    label: "PORT 443",
    text: "不是默认 11013",
    icon: AlertTriangle,
    className: "text-amber-200/85",
    iconClassName: "text-amber-300",
  },
  {
    label: "NO FOREIGN RELAY",
    text: "国外机器需禁用中转能力",
    icon: ShieldAlert,
    className: "text-rose-200/80",
    iconClassName: "text-rose-300",
  },
]

export function HomepageNotices() {
  return (
    <div
      className="flex w-full max-w-4xl flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-lg border border-cyan-300/10 bg-slate-950/35 px-3 py-2 text-xs text-slate-400 shadow-[0_16px_44px_rgba(2,8,23,0.22)] backdrop-blur-md"
      aria-label="首页提醒"
    >
      {notices.map(({ label, text, icon: Icon, className, iconClassName }) => (
        <div
          key={label}
          className={cn("flex items-center gap-2 text-left", className)}
        >
          <Icon className={cn("size-3.5 shrink-0", iconClassName)} />
          <p className="leading-5">
            <span className="font-medium uppercase tracking-[0.08em]">{label}</span>
            <span className="mx-1.5 text-slate-500">/</span>
            <span className="text-slate-400">{text}</span>
          </p>
        </div>
      ))}
    </div>
  )
}
