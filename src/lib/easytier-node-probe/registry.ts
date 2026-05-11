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
  srcProtocolProbe,
  srvProtocolProbe,
  txtProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/dns-connector-probes"
import { tcpProtocolProbe } from "@/lib/easytier-node-probe/protocols/tcp-probe"
import { udpProtocolProbe } from "@/lib/easytier-node-probe/protocols/udp-probe"
import {
  wsProtocolProbe,
  wssProtocolProbe,
} from "@/lib/easytier-node-probe/protocols/websocket-probes"
import { type EasyTierProbeProtocol } from "@/lib/easytier-node-probe/probe-types"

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
  srcProtocolProbe,
]

const protocolProbeMap = new Map<EasyTierProbeProtocol, EasyTierNodeProtocolProbe>(
  protocolProbes.map((probe) => [probe.protocol, probe])
)

export function getProtocolProbe(protocol: EasyTierProbeProtocol) {
  return protocolProbeMap.get(protocol)
}
