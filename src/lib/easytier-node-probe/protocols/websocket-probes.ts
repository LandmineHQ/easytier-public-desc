import { EasyTierWsProbe } from "@/lib/easytier-node-probe/websocket/browser-websocket-probe"
import { NodeEasyTierWebSocket } from "@/lib/easytier-node-probe/websocket/node-websocket"

import { createErrorResult } from "@/lib/easytier-node-probe/shared"
import { type EasyTierNodeProtocolProbe } from "@/lib/easytier-node-probe/types"

function createWebSocketProtocolProbe(
  protocol: "ws" | "wss"
): EasyTierNodeProtocolProbe {
  return {
    protocol,
    kind: "direct",
    async probe(rawUrl, context) {
      const checkedAt = Date.now()
      const startedAt = performance.now()

      try {
        return await new EasyTierWsProbe({
          timeoutMs: context.options.timeoutMs,
          websocket: NodeEasyTierWebSocket as unknown as typeof WebSocket,
          now: () => performance.now(),
        }).probe(rawUrl, { timeoutMs: context.options.timeoutMs })
      } catch (error) {
        return createErrorResult(rawUrl, protocol, checkedAt, startedAt, error)
      }
    },
  }
}

export const wsProtocolProbe = createWebSocketProtocolProbe("ws")
export const wssProtocolProbe = createWebSocketProtocolProbe("wss")
