import { Cloud } from "lucide-react"

import { RpcEndpointsCard } from "@/components/rpc-endpoints-card"
import { ServiceDetailsDrawer } from "@/components/service-details-drawer"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <section className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex w-full max-w-5xl flex-col items-center gap-7">
          <div className="w-full max-w-4xl text-center">
            <h1 className="text-2xl font-semibold tracking-normal text-foreground sm:text-3xl">
              EasyTier 公共打洞服务
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">仅提供打洞，不提供中转服务。</p>
          </div>

          <div className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-stretch">
            <RpcEndpointsCard />

            <Card size="sm" className="rounded-lg bg-muted/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cloud className="size-4 text-sky-600" />
                  服务器信息
                </CardTitle>
                <CardDescription>服务器本身在天翼云。</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground">服务类型</p>
                  <p className="mt-1 text-sm font-medium">打洞服务，不提供中转</p>
                </div>
                <Separator />
                <div>
                  <p className="text-xs text-muted-foreground">费用</p>
                  <p className="mt-1 text-sm font-medium">免费使用</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <ServiceDetailsDrawer />
        </div>
      </section>
    </main>
  )
}
