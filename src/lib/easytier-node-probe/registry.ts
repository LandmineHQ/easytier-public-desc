import {
  httpProtocolProbe,
  httpsProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/http-connector-probes"
import {
  faketcpProtocolProbe,
  quicProtocolProbe,
  wgProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/unsupported-probes"
import {
  srvProtocolProbe,
  txtProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/dns-connector-probes"
import { tcpProtocolProbe } from "@/lib/easytier-node-probe/protocols/tcp-probe"
import { udpProtocolProbe } from "@/lib/easytier-node-probe/protocols/udp-probe"
import {
  wsProtocolProbe,
  wssProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/websocket-probes"
import {
  easyTierDirectProbeProtocols,
  easyTierListenerProtocols,
  type EasyTierDirectProbeProtocol,
  type EasyTierListenerProtocol,
  type EasyTierProbeProtocol,
} from "@/lib/easytier-node-probe/probe-types"

import { type EasyTierNodeProtocolProbe } from "@/lib/easytier-node-probe/types"

const protocolProbes: EasyTierNodeProtocolProbe[] = [
  tcpProtocolProbe,
  udpProtocolProbe,
  wgProtocolProbe,
  wsProtocolProbe,
  wssProtocolProbe,
  quicProtocolProbe,
  faketcpProtocolProbe,
  httpProtocolProbe,
  httpsProtocolProbe,
  txtProtocolProbe,
  srvProtocolProbe,
]

const protocolProbeMap = new Map<EasyTierProbeProtocol, EasyTierNodeProtocolProbe>(
  protocolProbes.map((probe) => [probe.protocol, probe])
)

export function getProtocolProbe(protocol: EasyTierProbeProtocol) {
  return protocolProbeMap.get(protocol)
}

export function getRegisteredProtocolProbes() {
  return [...protocolProbes]
}

export function getImplementedDirectProbeProtocols(): EasyTierDirectProbeProtocol[] {
  return protocolProbes
    .filter((probe): probe is EasyTierNodeProtocolProbe & { protocol: EasyTierDirectProbeProtocol } => (
      probe.kind === "direct" &&
      easyTierDirectProbeProtocols.includes(probe.protocol as EasyTierDirectProbeProtocol)
    ))
    .map((probe) => probe.protocol)
}

export function getPlannedListenerProbeProtocols(): EasyTierListenerProtocol[] {
  return protocolProbes
    .filter((probe): probe is EasyTierNodeProtocolProbe & { protocol: EasyTierListenerProtocol } => (
      probe.kind === "planned" &&
      easyTierListenerProtocols.includes(probe.protocol as EasyTierListenerProtocol)
    ))
    .map((probe) => probe.protocol)
}
