"use client"

import {
  AlertTriangle,
  BookOpenText,
  ChevronDown,
  ExternalLink,
  Gamepad2,
  MonitorUp,
  Network,
  ShieldAlert,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
            <DrawerDescription>端口、使用场景、教程链接和风险提醒。</DrawerDescription>
          </DrawerHeader>

          <div className="grid gap-4 pb-2">
            <Alert className="border-amber-200 bg-amber-50 text-amber-950">
              <AlertTriangle className="size-4" />
              <AlertTitle>端口提醒</AlertTitle>
              <AlertDescription className="text-amber-900">
                注意端口是 <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">443</code>，不是默认的{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">11013</code>。
              </AlertDescription>
            </Alert>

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

            <Alert variant="destructive" className="border-red-200 bg-red-50">
              <ShieldAlert className="size-4" />
              <AlertTitle>警告</AlertTitle>
              <AlertDescription>
                请不要将自己的国外机器加入到你自己的网络中，可能会导致国外 IP 被墙。除非你禁止了国外机器的中转能力。
              </AlertDescription>
            </Alert>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}
