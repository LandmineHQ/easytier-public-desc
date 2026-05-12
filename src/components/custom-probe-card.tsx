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
    <div
      data-custom-card
      className="relative rounded-lg p-px shadow-[0_20px_56px_rgba(6,182,212,0.16)]"
    >
      <div className="absolute inset-0 rounded-lg bg-[linear-gradient(90deg,rgba(34,211,238,0.62),rgba(45,212,191,0.18),rgba(8,47,73,0.82))]" />

      <Card className="relative overflow-hidden rounded-[7px] border-0 bg-[#061320]/98 py-0 text-slate-100 shadow-none">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(34,211,238,0.12),transparent)]" />
        <CardHeader className="relative gap-3 p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-emerald-300/20 bg-emerald-300/10 text-emerald-200 shadow-[0_0_28px_rgba(16,185,129,0.16)]">
              <Activity className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-lg font-semibold text-white sm:text-xl">
                  自定义检测
                </CardTitle>
                <Badge
                  className="gap-1 border-amber-300/25 bg-amber-300/10 text-amber-100"
                  variant="outline"
                >
                  <LockKeyhole className="size-3" />
                  暂不开放
                </Badge>
              </div>
              <CardDescription className="mt-1 text-slate-400">
                API 已保留自助查询入口，当前仅开放固定 RPC 入口探测。
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="relative space-y-4 p-5 pt-0 sm:p-6 sm:pt-0">
          <form className="space-y-3">
            <div className="overflow-hidden rounded-lg border border-cyan-300/15 bg-[#020817]/92 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
              <Table className="min-w-[520px]">
                <TableHeader>
                  <TableRow className="border-cyan-300/15 hover:bg-transparent">
                    <TableHead className="h-9 px-3 text-xs font-medium text-slate-400">
                      探测地址
                    </TableHead>
                    <TableHead className="h-9 w-36 px-3 text-right text-xs font-medium text-slate-400">
                      操作
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow className="border-cyan-300/10 hover:bg-cyan-300/[0.03]">
                    <TableCell className="px-3 py-3">
                      <Input
                        disabled
                        placeholder="自助查询暂不开放"
                        className="h-10 rounded-lg border-cyan-300/10 bg-slate-950/70 font-mono text-sm text-slate-300 placeholder:text-slate-500 disabled:opacity-60"
                      />
                    </TableCell>
                    <TableCell className="w-36 px-3 py-3 text-right">
                      <Button
                        type="button"
                        className="h-10 w-full bg-cyan-300/10 text-cyan-100"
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
            <p className="text-xs leading-5 text-slate-400">{reason}</p>
          </form>

          <div className="rounded-lg border border-dashed border-cyan-300/15 bg-cyan-300/[0.03] p-4 text-sm text-slate-400">
            自助查询 API 当前返回暂不开放，后续接入更多协议探测后再启用。
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
