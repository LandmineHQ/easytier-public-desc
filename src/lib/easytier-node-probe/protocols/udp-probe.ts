import crypto from "node:crypto"
import dgram from "node:dgram"
import dns from "node:dns/promises"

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

const udpHeaderSize = 8
const udpPacketTypeSyn = 1
const udpPacketTypeSack = 2
const udpPacketTypeData = 3

export const udpProtocolProbe: EasyTierNodeProtocolProbe = {
  protocol: "udp",
  kind: "direct",
  async probe(rawUrl, context) {
    const checkedAt = Date.now()
    const startedAt = performance.now()

    try {
      const response = await probeUdpEndpoint(rawUrl, context.options.timeoutMs)

      return createHandshakeResult(rawUrl, "udp", response, checkedAt, startedAt)
    } catch (error) {
      return createErrorResult(rawUrl, "udp", checkedAt, startedAt, error)
    }
  },
}

async function probeUdpEndpoint(rawUrl: string, timeoutMs: number) {
  const url = new URL(rawUrl)
  const port = getUrlPort(url, "udp")
  const address = await dns.lookup(url.hostname)
  const socket = dgram.createSocket(address.family === 6 ? "udp6" : "udp4")
  const connId = crypto.randomBytes(4).readUInt32LE(0)
  const magic = crypto.randomBytes(8)
  const synPacket = createUdpPacket(connId, udpPacketTypeSyn, magic)
  const handshakePacket = createUdpPacket(
    connId,
    udpPacketTypeData,
    Buffer.from(buildEasyTierHandshakeFrame())
  )
  let phase: "sack" | "handshake" = "sack"

  return new Promise<ProbeResponse>((resolve, reject) => {
    let settled = false
    const timeoutId = setTimeout(() => {
      settle(() => reject(new Error(`UDP EasyTier HandShake 超过 ${timeoutMs}ms`)))
    }, timeoutMs)

    const settle = (callback: () => void) => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timeoutId)
      socket.close()
      callback()
    }

    socket.on("message", (message) => {
      const packet = parseUdpPacket(message)

      if (!packet || packet.connId !== connId) {
        return
      }

      if (
        phase === "sack" &&
        packet.msgType === udpPacketTypeSack &&
        packet.payload.equals(magic)
      ) {
        phase = "handshake"
        socket.send(handshakePacket, port, address.address)
        return
      }

      if (phase === "handshake" && packet.msgType === udpPacketTypeData) {
        settle(() =>
          resolve(parseEasyTierHandshakeResponse(new Uint8Array(packet.payload)))
        )
      }
    })
    socket.once("error", (error) => {
      settle(() => reject(new Error(`UDP 连接失败: ${error.message}`)))
    })
    socket.send(synPacket, port, address.address)
  })
}

function createUdpPacket(connId: number, msgType: number, payload: Buffer) {
  const packet = Buffer.alloc(udpHeaderSize + payload.length)

  packet.writeUInt32LE(connId, 0)
  packet.writeUInt8(msgType, 4)
  packet.writeUInt8(0, 5)
  packet.writeUInt16LE(payload.length, 6)
  payload.copy(packet, udpHeaderSize)

  return packet
}

function parseUdpPacket(packet: Buffer) {
  if (packet.length < udpHeaderSize) {
    return null
  }

  const payloadLength = packet.readUInt16LE(6)

  if (payloadLength !== packet.length - udpHeaderSize) {
    return null
  }

  return {
    connId: packet.readUInt32LE(0),
    msgType: packet.readUInt8(4),
    payload: packet.subarray(udpHeaderSize),
  }
}
