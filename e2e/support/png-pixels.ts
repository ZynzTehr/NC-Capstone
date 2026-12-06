// e2e/support/png-pixels.ts
// Reads the colour of each pixel of a screenshot, so a browser row can check that a mark is painted where a person sees
// it. Only the form Playwright writes: 8-bit colour, with or without alpha, not interlaced.
import { inflateSync } from 'node:zlib'

export interface Pixels {
  width: number
  height: number
  /** Red, green and blue of the pixel at x and y, counted from the top left. */
  at: (x: number, y: number) => [number, number, number]
}

export function readPng(png: Buffer): Pixels {
  let offset = 8
  let width = 0
  let height = 0
  let channels = 0
  const data: Buffer[] = []
  while (offset < png.length) {
    const length = png.readUInt32BE(offset)
    const type = png.toString('latin1', offset + 4, offset + 8)
    const body = png.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = body.readUInt32BE(0)
      height = body.readUInt32BE(4)
      const depth = body[8]
      const colour = body[9]
      if (depth !== 8 || body[12] !== 0 || (colour !== 2 && colour !== 6)) throw new Error('an unexpected PNG form')
      channels = colour === 6 ? 4 : 3
    } else if (type === 'IDAT') {
      data.push(body)
    } else if (type === 'IEND') {
      break
    }
    offset += 12 + length
  }
  const raw = inflateSync(Buffer.concat(data))
  const stride = width * channels
  const out = Buffer.alloc(height * stride)
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)] ?? 0
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x] ?? 0
      const left = x >= channels ? (out[y * stride + x - channels] ?? 0) : 0
      const up = y > 0 ? (out[(y - 1) * stride + x] ?? 0) : 0
      const upLeft = x >= channels && y > 0 ? (out[(y - 1) * stride + x - channels] ?? 0) : 0
      let predicted = 0
      if (filter === 1) predicted = left
      else if (filter === 2) predicted = up
      else if (filter === 3) predicted = (left + up) >> 1
      else if (filter === 4) {
        const guess = left + up - upLeft
        const toLeft = Math.abs(guess - left)
        const toUp = Math.abs(guess - up)
        const toUpLeft = Math.abs(guess - upLeft)
        predicted = toLeft <= toUp && toLeft <= toUpLeft ? left : toUp <= toUpLeft ? up : upLeft
      } else if (filter !== 0) throw new Error(`an unexpected PNG filter ${filter}`)
      out[y * stride + x] = (value + predicted) & 255
    }
  }
  return {
    width,
    height,
    at: (x, y) => {
      const index = y * stride + x * channels
      return [out[index] ?? 0, out[index + 1] ?? 0, out[index + 2] ?? 0]
    },
  }
}
