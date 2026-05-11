import { AlertTriangle, ShieldAlert } from "lucide-react"

import { cn } from "@/lib/utils"

const notices = [
  {
    label: "端口提醒",
    text: "端口使用 443，不是 EasyTier 默认的 11013。",
    icon: AlertTriangle,
    className: "border-amber-200/70 bg-amber-50/45 text-amber-900",
    iconClassName: "text-amber-600",
  },
  {
    label: "风险提示",
    text: "不要将国外机器加入自己的网络，除非已禁止其中转能力。",
    icon: ShieldAlert,
    className: "border-rose-200/70 bg-rose-50/40 text-rose-900",
    iconClassName: "text-rose-600",
  },
]

export function HomepageNotices() {
  return (
    <div className="grid w-full max-w-4xl gap-2 sm:grid-cols-2" aria-label="首页提醒">
      {notices.map(({ label, text, icon: Icon, className, iconClassName }) => (
        <div
          key={label}
          className={cn(
            "flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-left shadow-[0_8px_26px_rgba(15,23,42,0.045)] backdrop-blur-sm",
            className
          )}
        >
          <Icon className={cn("size-4 shrink-0", iconClassName)} />
          <p className="text-xs leading-5 sm:text-[13px]">
            <span className="font-medium">{label}</span>
            <span className="mx-1 text-current/45">/</span>
            <span className="text-current/75">{text}</span>
          </p>
        </div>
      ))}
    </div>
  )
}
