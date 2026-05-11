"use client"

import { useMemo, useState } from "react"
import { Cable } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"

const rpcProtocols = ["ws", "wss"]
const rpcHost = "rpc.landmine.top"
const rpcPort = "443"

export function RpcEndpointsCard() {
  const [showPort, setShowPort] = useState(true)

  const endpoints = useMemo(
    () =>
      rpcProtocols.map((protocol) => ({
        protocol,
        endpoint: `${protocol}://${rpcHost}${showPort ? `:${rpcPort}` : ""}/`,
      })),
    [showPort]
  )

  return (
    <Card className="rounded-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Cable className="size-4 text-emerald-600" />
          连接地址
        </CardTitle>
        <CardDescription>将下列 RPC 地址填入 EasyTier 配置。</CardDescription>
        <CardAction>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="whitespace-nowrap">显示端口</span>
            <Switch
              size="sm"
              checked={showPort}
              onCheckedChange={setShowPort}
              aria-label="显示端口"
            />
          </label>
        </CardAction>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {endpoints.map(({ protocol, endpoint }) => (
            <div
              key={protocol}
              className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2"
            >
              <code className="break-all font-mono text-sm text-foreground">{endpoint}</code>
              <Badge variant="secondary" className="shrink-0 uppercase">
                {protocol}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
