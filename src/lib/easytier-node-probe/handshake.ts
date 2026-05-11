const peerManagerHeaderSize = 16
const packetTypeHandshake = 2
const easyTierMagic = 0xd1e1a5e1
const easyTierVersion = 1
const networkSecretDigestSize = 32
const defaultProbeNetworkName = "easytier-desc-probe"

export function buildEasyTierHandshakeFrame(peerId = createEasyTierProbePeerId()) {
  const payload = encodeEasyTierHandshakePayload(peerId)
  const frame = new ArrayBuffer(peerManagerHeaderSize + payload.length)
  const view = new DataView(frame)
  const bytes = new Uint8Array(frame)

  view.setUint32(0, peerId, true)
  view.setUint32(4, 0, true)
  view.setUint8(8, packetTypeHandshake)
  view.setUint8(9, 0)
  view.setUint8(10, 1)
  view.setUint8(11, 0)
  view.setUint32(12, payload.length, true)
  bytes.set(payload, peerManagerHeaderSize)

  return frame
}

export function parseEasyTierHandshakeResponse(data: Uint8Array) {
  if (data.length < peerManagerHeaderSize) {
    return { ok: false as const, reason: "EasyTier 响应过短，缺少 PeerManagerHeader" }
  }

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const packetType = view.getUint8(8)
  const payloadLength = view.getUint32(12, true)

  if (packetType !== packetTypeHandshake) {
    return { ok: false as const, reason: `EasyTier 响应包类型不是 HandShake: ${packetType}` }
  }

  if (payloadLength !== data.length - peerManagerHeaderSize) {
    return { ok: false as const, reason: "EasyTier 响应 payload 长度不匹配" }
  }

  const payload = data.slice(peerManagerHeaderSize)
  const decoded = decodeHandshakePayload(payload)

  if (decoded.magic !== easyTierMagic) {
    return { ok: false as const, reason: "EasyTier HandShake magic 不匹配" }
  }

  if (decoded.version !== easyTierVersion) {
    return { ok: false as const, reason: "EasyTier HandShake 版本不匹配" }
  }

  if (decoded.networkSecretDigestLength !== networkSecretDigestSize) {
    return { ok: false as const, reason: "EasyTier HandShake digest 长度不匹配" }
  }

  return {
    ok: true as const,
    peerId: decoded.peerId,
    networkName: decoded.networkName,
  }
}

function encodeEasyTierHandshakePayload(peerId: number) {
  const writer = new ProtoWriter()

  writer.writeUint32(1, easyTierMagic)
  writer.writeUint32(2, peerId)
  writer.writeUint32(3, easyTierVersion)
  writer.writeString(5, defaultProbeNetworkName)
  writer.writeBytes(6, new Uint8Array(networkSecretDigestSize))

  return writer.toBytes()
}

function createEasyTierProbePeerId() {
  const randomValues = new Uint32Array(1)

  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(randomValues)
  } else {
    randomValues[0] = Math.floor(Math.random() * 0xffffffff)
  }

  return randomValues[0] || 1
}

class ProtoWriter {
  private readonly chunks: number[] = []
  private readonly textEncoder = new TextEncoder()

  writeUint32(fieldNumber: number, value: number) {
    this.writeVarint((fieldNumber << 3) | 0)
    this.writeVarint(value)
  }

  writeString(fieldNumber: number, value: string) {
    this.writeBytes(fieldNumber, this.textEncoder.encode(value))
  }

  writeBytes(fieldNumber: number, value: Uint8Array) {
    this.writeVarint((fieldNumber << 3) | 2)
    this.writeVarint(value.length)
    this.chunks.push(...value)
  }

  toBytes() {
    return Uint8Array.from(this.chunks)
  }

  private writeVarint(value: number) {
    let current = value >>> 0

    while (current > 0x7f) {
      this.chunks.push((current & 0x7f) | 0x80)
      current >>>= 7
    }

    this.chunks.push(current)
  }
}

type DecodedHandshakePayload = {
  magic?: number
  peerId?: number
  version?: number
  networkName?: string
  networkSecretDigestLength?: number
}

function decodeHandshakePayload(payload: Uint8Array) {
  const decoder = new TextDecoder()
  const decoded: DecodedHandshakePayload = {}
  let offset = 0

  while (offset < payload.length) {
    const key = readVarint(payload, offset)
    offset = key.offset

    const fieldNumber = key.value >> 3
    const wireType = key.value & 0b111

    if (wireType === 0) {
      const value = readVarint(payload, offset)
      offset = value.offset

      if (fieldNumber === 1) {
        decoded.magic = value.value
      } else if (fieldNumber === 2) {
        decoded.peerId = value.value
      } else if (fieldNumber === 3) {
        decoded.version = value.value
      }
    } else if (wireType === 2) {
      const length = readVarint(payload, offset)
      offset = length.offset

      const value = payload.slice(offset, offset + length.value)
      offset += length.value

      if (fieldNumber === 5) {
        decoded.networkName = decoder.decode(value)
      } else if (fieldNumber === 6) {
        decoded.networkSecretDigestLength = value.length
      }
    } else {
      break
    }
  }

  return decoded
}

function readVarint(bytes: Uint8Array, startOffset: number) {
  let result = 0
  let shift = 0
  let offset = startOffset

  while (offset < bytes.length) {
    const byte = bytes[offset]
    result += (byte & 0x7f) * 2 ** shift
    offset += 1

    if ((byte & 0x80) === 0) {
      return { value: result, offset }
    }

    shift += 7
  }

  return { value: result, offset }
}
