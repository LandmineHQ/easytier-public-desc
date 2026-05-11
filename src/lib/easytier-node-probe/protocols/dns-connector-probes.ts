import dns from "node:dns/promises"

import {
  dnsSrvProtocols,
  parseConnectorUrls,
} from "@/lib/easytier-node-probe/shared"
import { createConnectorProtocolProbe } from "@/lib/easytier-node-probe/protocols/probe-factories"

async function resolveTxtConnectorUrls(rawUrl: string) {
  const url = new URL(rawUrl)
  const records = await dns.resolveTxt(url.hostname)

  return parseConnectorUrls(records.map((record) => record.join("")).join(" "))
}

async function resolveSrvConnectorUrls(rawUrl: string) {
  const url = new URL(rawUrl)
  const records = await Promise.allSettled(
    dnsSrvProtocols.map(async (srvProtocol) => {
      const srvRecords = await dns.resolveSrv(
        `_easytier._${srvProtocol}.${url.hostname}`
      )

      return srvRecords.map((record) => ({
        priority: record.priority,
        url: `${srvProtocol}://${record.name}:${record.port}/`,
        weight: record.weight,
      }))
    })
  )

  return records
    .flatMap((result) => (result.status === "fulfilled" ? result.value : []))
    .sort((a, b) => a.priority - b.priority || b.weight - a.weight)
    .map(({ url: connectorUrl }) => connectorUrl)
}

export const txtProtocolProbe = createConnectorProtocolProbe(
  "txt",
  resolveTxtConnectorUrls
)
export const srvProtocolProbe = createConnectorProtocolProbe(
  "srv",
  resolveSrvConnectorUrls
)
export const srcProtocolProbe = createConnectorProtocolProbe(
  "src",
  resolveSrvConnectorUrls
)
