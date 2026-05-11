import crypto from "node:crypto"
import net from "node:net"
import tls from "node:tls"

const websocketGuid = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

export class NodeEasyTierWebSocket {
  static readonly CONNECTING = 0
  static readonly OPEN = 1
  static readonly CLOSING = 2
  static readonly CLOSED = 3

  binaryType: BinaryType = "arraybuffer"
  bufferedAmount = 0
  extensions = ""
  protocol = ""
  readyState = NodeEasyTierWebSocket.CONNECTING
  url: string

  onopen: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent<ArrayBuffer>) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null

  private buffer = Buffer.alloc(0)
  private closeEmitted = false
  private handshaken = false
  private socket: net.Socket | tls.TLSSocket
  private readonly acceptKey: string

  constructor(rawUrl: string) {
    const url = new URL(rawUrl)

    if (url.protocol !== "ws:" && url.protocol !== "wss:") {
      throw new Error("Only ws:// and wss:// URLs are supported")
    }

    this.url = url.toString()
    this.acceptKey = crypto.randomBytes(16).toString("base64")

    const isSecure = url.protocol === "wss:"
    const port = url.port ? Number(url.port) : isSecure ? 443 : 80

    this.socket = isSecure
      ? tls.connect({
          host: url.hostname,
          port,
          rejectUnauthorized: false,
          servername: url.hostname,
        })
      : net.connect({ host: url.hostname, port })

    this.socket.setTimeout(10000, () => {
      this.fail("timeout")
    })
    this.socket.once(isSecure ? "secureConnect" : "connect", () => {
      this.writeHandshake(url)
    })
    this.socket.on("data", (chunk) => {
      this.handleData(chunk)
    })
    this.socket.once("error", () => {
      this.fail("socket error")
    })
    this.socket.once("close", () => {
      this.emitClose(1006, "socket closed")
    })
  }

  addEventListener() {}

  removeEventListener() {}

  dispatchEvent() {
    return false
  }

  send(data: string | ArrayBufferLike | ArrayBufferView) {
    if (this.readyState !== NodeEasyTierWebSocket.OPEN) {
      throw new Error("WebSocket is not open")
    }

    this.writeFrame(0x2, toBuffer(data))
  }

  close(code = 1000, reason = "closed") {
    if (this.readyState === NodeEasyTierWebSocket.CLOSED) {
      return
    }

    this.readyState = NodeEasyTierWebSocket.CLOSING

    if (this.handshaken) {
      const payload = Buffer.alloc(2)
      payload.writeUInt16BE(code, 0)
      this.writeFrame(0x8, payload)
    }

    this.socket.end()
    this.emitClose(code, reason)
  }

  private writeHandshake(url: URL) {
    const path = `${url.pathname || "/"}${url.search}`
    const host = url.host
    const request = [
      `GET ${path} HTTP/1.1`,
      `Host: ${host}`,
      "Connection: Upgrade",
      "Upgrade: websocket",
      `Sec-WebSocket-Key: ${this.acceptKey}`,
      "Sec-WebSocket-Version: 13",
      "",
      "",
    ].join("\r\n")

    this.socket.write(request)
  }

  private handleData(chunk: Buffer) {
    this.buffer = Buffer.concat([this.buffer, chunk])

    if (!this.handshaken) {
      const headerEnd = this.buffer.indexOf("\r\n\r\n")

      if (headerEnd === -1) {
        return
      }

      const head = this.buffer.subarray(0, headerEnd).toString("latin1")
      this.buffer = this.buffer.subarray(headerEnd + 4)

      if (!this.validateHandshake(head)) {
        this.fail("upgrade failed")
        return
      }

      this.handshaken = true
      this.readyState = NodeEasyTierWebSocket.OPEN
      this.onopen?.({} as Event)
    }

    this.readFrames()
  }

  private validateHandshake(head: string) {
    const lines = head.split("\r\n")

    if (!lines[0]?.includes(" 101 ")) {
      return false
    }

    const headers = new Map<string, string>()

    for (const line of lines.slice(1)) {
      const separatorIndex = line.indexOf(":")

      if (separatorIndex === -1) {
        continue
      }

      headers.set(
        line.slice(0, separatorIndex).trim().toLowerCase(),
        line.slice(separatorIndex + 1).trim()
      )
    }

    const expectedAccept = crypto
      .createHash("sha1")
      .update(`${this.acceptKey}${websocketGuid}`)
      .digest("base64")

    return headers.get("sec-websocket-accept") === expectedAccept
  }

  private readFrames() {
    while (this.buffer.length >= 2) {
      const firstByte = this.buffer[0]
      const secondByte = this.buffer[1]
      const opcode = firstByte & 0x0f
      const masked = (secondByte & 0x80) !== 0
      let payloadLength = secondByte & 0x7f
      let offset = 2

      if (payloadLength === 126) {
        if (this.buffer.length < 4) {
          return
        }

        payloadLength = this.buffer.readUInt16BE(2)
        offset = 4
      } else if (payloadLength === 127) {
        if (this.buffer.length < 10) {
          return
        }

        const high = this.buffer.readUInt32BE(2)
        const low = this.buffer.readUInt32BE(6)
        payloadLength = high * 2 ** 32 + low
        offset = 10
      }

      const maskOffset = offset

      if (masked) {
        offset += 4
      }

      if (this.buffer.length < offset + payloadLength) {
        return
      }

      const frame = this.buffer
      let payload = frame.subarray(offset, offset + payloadLength)
      this.buffer = frame.subarray(offset + payloadLength)

      if (masked) {
        const mask = frame.subarray(maskOffset, maskOffset + 4)
        payload = unmaskPayload(payload, mask)
      }

      if (opcode === 0x2) {
        this.onmessage?.({ data: toArrayBuffer(payload) } as MessageEvent<ArrayBuffer>)
      } else if (opcode === 0x8) {
        this.emitClose(1000, "remote closed")
        this.socket.end()
        return
      } else if (opcode === 0x9) {
        this.writeFrame(0xa, payload)
      }
    }
  }

  private writeFrame(opcode: number, payload: Buffer) {
    const mask = crypto.randomBytes(4)
    const header =
      payload.length < 126
        ? Buffer.alloc(2)
        : payload.length < 65536
          ? Buffer.alloc(4)
          : Buffer.alloc(10)

    header[0] = 0x80 | opcode

    if (payload.length < 126) {
      header[1] = 0x80 | payload.length
    } else if (payload.length < 65536) {
      header[1] = 0x80 | 126
      header.writeUInt16BE(payload.length, 2)
    } else {
      header[1] = 0x80 | 127
      header.writeUInt32BE(0, 2)
      header.writeUInt32BE(payload.length, 6)
    }

    const maskedPayload = Buffer.alloc(payload.length)

    for (let index = 0; index < payload.length; index += 1) {
      maskedPayload[index] = payload[index] ^ mask[index % 4]
    }

    this.socket.write(Buffer.concat([header, mask, maskedPayload]))
  }

  private fail(reason: string) {
    if (this.readyState === NodeEasyTierWebSocket.CLOSED) {
      return
    }

    this.readyState = NodeEasyTierWebSocket.CLOSED
    this.socket.destroy()
    this.onerror?.({} as Event)
    this.emitClose(1006, reason)
  }

  private emitClose(code: number, reason: string) {
    if (this.closeEmitted) {
      return
    }

    this.closeEmitted = true
    this.readyState = NodeEasyTierWebSocket.CLOSED
    this.onclose?.({ code, reason } as CloseEvent)
  }
}

function toBuffer(data: string | ArrayBufferLike | ArrayBufferView) {
  if (typeof data === "string") {
    return Buffer.from(data)
  }

  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength)
  }

  return Buffer.from(data)
}

function toArrayBuffer(buffer: Buffer) {
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength
  ) as ArrayBuffer
}

function unmaskPayload(payload: Buffer, mask: Buffer) {
  const unmaskedPayload = Buffer.alloc(payload.length)

  for (let index = 0; index < payload.length; index += 1) {
    unmaskedPayload[index] = payload[index] ^ mask[index % 4]
  }

  return unmaskedPayload
}
