import { createUnsupportedProtocolProbe } from "@/lib/easytier-node-probe/protocols/probe-factories"

export const wgProtocolProbe = createUnsupportedProtocolProbe("wg")
export const quicProtocolProbe = createUnsupportedProtocolProbe("quic")
export const faketcpProtocolProbe = createUnsupportedProtocolProbe("faketcp")
