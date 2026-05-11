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
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    label: "虚拟组网",
    icon: Network,
    className: "border-sky-200 bg-sky-50 text-sky-700",
  },
  {
    label: "远程桌面",
    icon: MonitorUp,
    className: "border-violet-200 bg-violet-50 text-violet-700",
  },
]

export function ServiceDetailsDrawer() {
  return (
    <Drawer direction="bottom">
      <DrawerTrigger className={cn(buttonVariants({ variant: "outline", size: "lg" }), "gap-2")}>
        更多说明
        <ChevronDown className="size-4" />
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto flex max-h-[76vh] w-full max-w-5xl flex-col overflow-y-auto px-4 pb-6 sm:px-6 lg:px-8">
          <DrawerHeader className="px-0 text-left">
            <DrawerTitle>使用提示</DrawerTitle>
            <DrawerDescription>使用场景和教程链接。</DrawerDescription>
          </DrawerHeader>

          <div className="grid gap-4 pb-2">
            <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
              <Card className="rounded-lg">
                <CardHeader>
                  <CardTitle>适用场景</CardTitle>
                  <CardDescription>原文提到的常见用途。</CardDescription>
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

              <Card className="rounded-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpenText className="size-4 text-sky-600" />
                    软件使用教程
                  </CardTitle>
                  <CardDescription>具体软件配置步骤可参考博客园教程。</CardDescription>
                  <CardAction>
                    <a
                      href="https://www.cnblogs.com/landminehq/p/20007985"
                      target="_blank"
                      rel="noreferrer"
                      className={cn(buttonVariants({ size: "sm" }), "gap-1.5")}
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
