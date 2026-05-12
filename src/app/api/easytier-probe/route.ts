import { NextResponse } from "next/server"

import {
  getCustomProbeAvailability,
  getPublicRpcProbeSnapshot,
} from "@/lib/easytier-node-probe/service"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET() {
  const snapshot = await getPublicRpcProbeSnapshot()

  return NextResponse.json(snapshot)
}

export async function POST() {
  const customProbe = getCustomProbeAvailability()

  return NextResponse.json(
    {
      customProbe,
      error: customProbe.reason,
    },
    { status: 403 }
  )
}
