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
    className: "border-emerald-300/20 bg-emerald-300/10 text-emerald-100",
  },
  {
    label: "虚拟组网",
    icon: Network,
    className: "border-cyan-300/20 bg-cyan-300/10 text-cyan-100",
  },
  {
    label: "远程桌面",
    icon: MonitorUp,
    className: "border-violet-300/20 bg-violet-300/10 text-violet-100",
  },
]

export function ServiceDetailsDrawer() {
  return (
    <Drawer direction="bottom">
      <DrawerTrigger
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "gap-2 border-cyan-300/15 bg-slate-950/35 text-slate-300 shadow-[0_12px_34px_rgba(2,8,23,0.2)] hover:bg-cyan-300/10 hover:text-cyan-100"
        )}
      >
        更多说明
        <ChevronDown className="size-4" />
      </DrawerTrigger>
      <DrawerContent className="border-cyan-300/15 bg-[#071827] text-slate-100">
        <div className="mx-auto flex max-h-[76vh] w-full max-w-5xl flex-col overflow-y-auto px-4 pb-6 sm:px-6 lg:px-8">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle className="text-white">使用提示</DrawerTitle>
            <DrawerDescription className="text-slate-400">使用场景和教程链接。</DrawerDescription>
          </DrawerHeader>

          <div className="grid gap-4 pb-2">
            <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
              <Card className="rounded-lg border-cyan-300/10 bg-slate-950/35 text-slate-100">
                <CardHeader>
                  <CardTitle className="text-white">适用场景</CardTitle>
                  <CardDescription className="text-slate-400">原文提到的常见用途。</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {useCases.map(({ label, icon: Icon, className }) => (
                      <Badge key={label} variant="outline" className={cn("h-7 gap-1.5", className)}>
                        <Icon className="size-3.5" />
                        {label}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-lg border-cyan-300/10 bg-slate-950/35 text-slate-100">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpenText className="size-4 text-cyan-300" />
                    软件使用教程
                  </CardTitle>
                  <CardDescription className="text-slate-400">具体软件配置步骤可参考博客园教程。</CardDescription>
                  <CardAction>
                    <a
                      href="https://www.cnblogs.com/landminehq/p/20007985"
                      target="_blank"
                      rel="noreferrer"
                      className={cn(buttonVariants({ size: "sm" }), "gap-1.5 bg-cyan-200 text-slate-950 hover:bg-cyan-100")}
                    >
                      打开教程
                      <ExternalLink className="size-3.5" />
                    </a>
                  </CardAction>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-6 text-slate-400">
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
