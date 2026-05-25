"use client"

import { Activity, LockKeyhole } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { type EasyTierCustomProbeAvailability } from "@/lib/easytier-node-probe/probe-types"

type CustomProbeCardProps = {
  customProbe?: EasyTierCustomProbeAvailability
}

export function CustomProbeCard({ customProbe }: CustomProbeCardProps) {
  const reason = customProbe?.reason ?? "自助查询暂不开放"

  return (
    <Card
      data-custom-card
      className="industrial-panel industrial-screws relative gap-0 overflow-hidden rounded-2xl border-0 bg-transparent py-0 text-foreground"
    >
      <div className="absolute right-7 top-5 hidden gap-1.5 sm:flex" aria-hidden="true">
        <span className="industrial-vent h-5" />
        <span className="industrial-vent h-5" />
        <span className="industrial-vent h-5" />
      </div>

      <CardHeader className="relative z-10 gap-3 p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/70 bg-background text-[#ff4757] shadow-[var(--shadow-floating)]">
            <Activity className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl font-bold text-[#2d3436] drop-shadow-[0_1px_0_#ffffff]">
                自定义检测
              </CardTitle>
              <Badge
                className="h-7 gap-1 rounded-md border-amber-500/35 bg-amber-100 px-2.5 font-mono text-xs font-bold uppercase text-amber-900 shadow-[var(--shadow-sharp)]"
                variant="outline"
              >
                <LockKeyhole className="size-3.5" />
                暂不开放
              </Badge>
            </div>
            <CardDescription className="mt-1 text-muted-foreground">
              API 已保留自助查询入口，当前仅开放固定 RPC 入口探测。
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative z-10 space-y-4 p-5 pt-0 sm:p-6 sm:pt-0">
        <form className="space-y-3">
          <div className="industrial-recessed overflow-hidden rounded-2xl p-2">
            <Table className="min-w-[520px]">
              <TableHeader>
                <TableRow className="border-[#babecc]/70 hover:bg-transparent">
                  <TableHead className="h-9 px-3 font-mono text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    探测地址
                  </TableHead>
                  <TableHead className="h-9 w-36 px-3 text-right font-mono text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="border-transparent hover:bg-transparent">
                  <TableCell className="px-3 py-3">
                    <Input
                      disabled
                      placeholder="自助查询暂不开放"
                      className="industrial-input rounded-xl px-4 text-sm text-muted-foreground placeholder:text-muted-foreground/70 disabled:opacity-70"
                    />
                  </TableCell>
                  <TableCell className="w-36 px-3 py-3 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      className="industrial-button-secondary w-full rounded-xl"
                      disabled
                    >
                      <LockKeyhole className="size-4" />
                      暂不开放
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">{reason}</p>
        </form>

        <div className="rounded-2xl border border-dashed border-[#a3b1c6] bg-[#f0f2f5]/70 p-4 text-sm leading-6 text-muted-foreground shadow-[var(--shadow-sharp)]">
          自助查询 API 当前返回暂不开放，后续接入更多协议探测后再启用。
        </div>
      </CardContent>
    </Card>
  )
}
