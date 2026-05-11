import {
  parseConnectorUrls,
  parseRedirectConnectorUrls,
} from "@/lib/easytier-node-probe/shared"
import { createConnectorProtocolProbe } from "@/lib/easytier-node-probe/protocols/probe-factories"

async function resolveHttpConnectorUrls(rawUrl: string, timeoutMs: number) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeoutMs)

  const response = await fetch(rawUrl, {
    headers: {
      "User-Agent": "easytier-desc-probe",
      "X-Network-Name": "easytier-desc-probe",
    },
    redirect: "manual",
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeoutId)
  })

  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location")

    if (!location) {
      return []
    }

    return parseRedirectConnectorUrls(rawUrl, location)
  }

  if (!response.ok) {
    return []
  }

  return parseConnectorUrls(await response.text())
}

export const httpProtocolProbe = createConnectorProtocolProbe(
  "http",
  resolveHttpConnectorUrls
)
export const httpsProtocolProbe = createConnectorProtocolProbe(
  "https",
  resolveHttpConnectorUrls
)
