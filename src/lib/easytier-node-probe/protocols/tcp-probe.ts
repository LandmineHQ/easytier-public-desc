import net from "node:net"

import {
  buildEasyTierHandshakeFrame,
  parseEasyTierHandshakeResponse,
} from "@/lib/easytier-node-probe/handshake"

import {
  createErrorResult,
  createHandshakeResult,
  getUrlPort,
  type ProbeResponse,
} from "@/lib/easytier-node-probe/shared"
import { type EasyTierNodeProtocolProbe } from "@/lib/easytier-node-probe/types"

export const tcpProtocolProbe: EasyTierNodeProtocolProbe = {
  protocol: "tcp",
  kind: "direct",
  async probe(rawUrl, context) {
    const checkedAt = Date.now()
    const startedAt = performance.now()

    try {
      const response = await probeTcpEndpoint(rawUrl, context.options.timeoutMs)

      return createHandshakeResult(rawUrl, "tcp", response, checkedAt, startedAt)
    } catch (error) {
      return createErrorResult(rawUrl, "tcp", checkedAt, startedAt, error)
    }
  },
}

async function probeTcpEndpoint(rawUrl: string, timeoutMs: number) {
  const url = new URL(rawUrl)
  const port = getUrlPort(url, "tcp")
  const handshakeFrame = Buffer.from(buildEasyTierHandshakeFrame())
  const tcpFrame = Buffer.alloc(4 + handshakeFrame.length)

  tcpFrame.writeUInt32LE(handshakeFrame.length, 0)
  handshakeFrame.copy(tcpFrame, 4)

  return new Promise<ProbeResponse>((resolve, reject) => {
    const socket = net.connect({ host: url.hostname, port })
    let responseBuffer = Buffer.alloc(0)
    let settled = false

    const settle = (callback: () => void) => {
      if (settled) {
        return
      }

      settled = true
      socket.destroy()
      callback()
    }

    socket.setTimeout(timeoutMs, () => {
      settle(() => reject(new Error(`TCP EasyTier HandShake 超过 ${timeoutMs}ms`)))
    })
    socket.once("connect", () => {
      socket.write(tcpFrame)
    })
    socket.on("data", (chunk) => {
      responseBuffer = Buffer.concat([responseBuffer, chunk])

      if (responseBuffer.length < 4) {
        return
      }

      const payloadLength = responseBuffer.readUInt32LE(0)

      if (responseBuffer.length < 4 + payloadLength) {
        return
      }

      const payload = responseBuffer.subarray(4, 4 + payloadLength)
      settle(() =>
        resolve(parseEasyTierHandshakeResponse(new Uint8Array(payload)))
      )
    })
    socket.once("error", (error: NodeJS.ErrnoException) => {
      const detail = [error.code, error.message].filter(Boolean).join(" ")

      settle(() => reject(new Error(`TCP 连接失败: ${detail || "unknown error"}`)))
    })
  })
}
