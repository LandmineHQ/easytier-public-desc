"use client"

import {
  BookOpenText,
  ChevronDown,
  ExternalLink,
  Gamepad2,
  MonitorUp,
  Network,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { cn } from "@/lib/utils"

const useCases = [
  {
    label: "游戏局域网联机",
    icon: Gamepad2,
    className: "border-emerald-500/30 bg-emerald-100 text-emerald-800",
  },
  {
    label: "虚拟组网",
    icon: Network,
    className: "border-[#ff4757]/35 bg-[#ff4757]/10 text-[#9f1f2d]",
  },
  {
    label: "远程桌面",
    icon: MonitorUp,
    className: "border-[#a3b1c6] bg-[#d1d9e6] text-[#2d3436]",
  },
]

export function ServiceDetailsDrawer() {
  return (
    <Drawer direction="bottom">
      <DrawerTrigger
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "industrial-button-secondary gap-2 rounded-xl px-5"
        )}
      >
        更多说明
        <ChevronDown className="size-4" />
      </DrawerTrigger>
      <DrawerContent className="border-white/70 bg-background text-foreground shadow-[var(--shadow-floating)]">
        <div className="mx-auto flex max-h-[76vh] w-full max-w-5xl flex-col overflow-y-auto px-4 pb-6 sm:px-6 lg:px-8">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle className="text-[#2d3436] drop-shadow-[0_1px_0_#ffffff]">使用提示</DrawerTitle>
            <DrawerDescription className="text-muted-foreground">使用场景和教程链接。</DrawerDescription>
          </DrawerHeader>

          <div className="grid gap-4 pb-2">
            <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
              <Card className="industrial-panel industrial-screws rounded-2xl border-0 bg-transparent text-foreground">
                <CardHeader>
                  <CardTitle className="text-[#2d3436] drop-shadow-[0_1px_0_#ffffff]">适用场景</CardTitle>
                  <CardDescription className="text-muted-foreground">原文提到的常见用途。</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {useCases.map(({ label, icon: Icon, className }) => (
                      <Badge
                        key={label}
                        variant="outline"
                        className={cn("h-7 gap-1.5 rounded-md px-2.5 font-mono text-xs font-bold shadow-[var(--shadow-sharp)]", className)}
                      >
                        <Icon className="size-3.5" />
                        {label}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="industrial-panel industrial-screws rounded-2xl border-0 bg-transparent text-foreground">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpenText className="size-4 text-[#ff4757]" />
                    软件使用教程
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">具体软件配置步骤可参考博客园教程。</CardDescription>
                  <CardAction>
                    <a
                      href="https://www.cnblogs.com/landminehq/p/20007985"
                      target="_blank"
                      rel="noreferrer"
                      className={cn(buttonVariants({ size: "sm" }), "industrial-button-primary !min-h-10 gap-1.5 rounded-xl px-3")}
                    >
                      打开教程
                      <ExternalLink className="size-3.5" />
                    </a>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-muted-foreground">
                    页面仅整理公共打洞服务的地址、端口和注意事项；软件本身的安装、组网和参数说明请以教程为准。
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
