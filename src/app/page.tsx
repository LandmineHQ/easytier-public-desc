import {
  AlertTriangle,
  BookOpenText,
  Cable,
  Cloud,
  ExternalLink,
  Gamepad2,
  MonitorUp,
  Network,
  RadioTower,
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
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

const rpcEndpoints = [
  "ws://rpc.landmine.top/",
  "wss://rpc.landmine.top/",
  "wss://rpc.landmine.top:443/",
]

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

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <section className="border-b bg-muted/30">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                <RadioTower className="size-3" />
                公共 RPC
              </Badge>
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
                仅提供打洞
              </Badge>
            </div>

            <div className="max-w-3xl space-y-3">
              <h1 className="text-3xl font-semibold tracking-normal text-foreground sm:text-4xl">
                EasyTier 公共打洞服务
              </h1>
              <p className="text-base leading-7 text-muted-foreground sm:text-lg">
                仅提供打洞，不提供中转服务。wss+cdn 穿透力强，可用于游戏局域网联机、虚拟组网、远程桌面等场景。
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[1.25fr_0.75fr]">
            <Card className="rounded-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cable className="size-4 text-emerald-600" />
                  连接地址
                </CardTitle>
                <CardDescription>将下列 RPC 地址填入 EasyTier 配置。</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {rpcEndpoints.map((endpoint) => (
                    <div
                      key={endpoint}
                      className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2"
                    >
                      <code className="break-all font-mono text-sm text-foreground">{endpoint}</code>
                      <Badge variant="secondary" className="shrink-0">
                        RPC
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cloud className="size-4 text-sky-600" />
                  服务器信息
                </CardTitle>
                <CardDescription>服务器本身在天翼云。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">服务类型</p>
                  <p className="mt-1 font-medium">打洞服务，不提供中转</p>
                </div>
                <Separator />
                <div>
                  <p className="text-sm text-muted-foreground">费用</p>
                  <p className="mt-1 font-medium">免费使用</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <Alert className="border-amber-200 bg-amber-50 text-amber-950">
          <AlertTriangle className="size-4" />
          <AlertTitle>端口提醒</AlertTitle>
          <AlertDescription className="text-amber-900">
            注意端口是 <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">443</code>，不是默认的{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono">11013</code>。
          </AlertDescription>
        </Alert>

        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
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
      </section>
    </main>
  )
}
