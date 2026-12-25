// Noise for every engine: hashes, value noise, fractal sums, and the eroded and ridged noise the terrain is made of.
import { abs, clamp, dot, floor, fract, mix, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'

/** 0 below zero, 1 above, with a hair of softening. */
export const step01 = (v: number) => smoothstep(0, 0.001, v)
export const hash1 = (x: number) => fract(sin(x * 127.1) * 43758.5453)
export const hash2 = (v: vec2) => fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453)
/** One hash per pair of offsets from the same cell. */
export const hashOffsets = (cell: vec2, x: number, y: number) => fract(sin((cell.x + x) * 127.1 + (cell.y + y) * 311.7) * 43758.5453)
/** The hashes of a lattice cell's four corners in one go: an engine copies a function's code at every call, so four calls take four times the room. */
export const corners = (cell: vec4) => {
  const a = vec4(cell * vec4(127.1, 311.7, 127.1, 311.7))

  return vec4(fract(sin(a.xzxz + a.yyww) * 43758.5453))
}
/** The four corners' values blended at `u` in the cell. */
export const blended = (h: vec4, u: vec2) => {
  const row = vec2(mix(h.xy, h.zw, u.y))

  return mix(row.x, row.y, u.x)
}
export const noise1 = (x: number) => mix(hash1(floor(x)), hash1(floor(x) + 1), smoothstep(0, 1, fract(x)))
export const noise2 = (v: vec2) => {
  const i = vec2(floor(v))
  const u = vec2(smoothstep(0, 1, fract(v)))

  return blended(corners(vec4(i.xyxy + vec4(0, 0, 1, 1))), u)
}
export const fbm2 = (v: vec2) => {
  let s = 0
  let a = 0.5
  let q = vec2(v)
  for (let i = 0; i < 4; i += 1) {
    s += a * noise2(q)
    q = vec2(q * 2.03 + vec2(1.7, -0.9))
    a *= 0.5
  }

  return s
}
/** The Milky Way's bend, glow and dust. The last two samples use the offsets from the middle pair. */
export const bandNoise = (g: vec2) => {
  const flat = vec2(g * vec2(5, 11))
  let field = vec4(0)
  let dust = 0
  for (let k = 0; k < 6; k += 1) {
    const q = vec2(flat + (field.zw - 0.5) * 0.9)
    const at = vec2(k < 1 ? g * 1.3 + vec2(2, 0) : k < 2 ? g * vec2(5, 9) + 7
      : k < 3 ? flat + 3 : k < 4 ? flat + 9.7 : k < 5 ? q + 11 : q * 3.1 + 5)
    const n = fbm2(at)
    if (k < 4) {
      field = vec4(field.yzw, n)
    } else {
      dust += n * (k < 5 ? 0.62 : 0.3)
    }
  }

  return vec3(field.xy, dust)
}
/** Value noise from -1 to 1 with its two derivatives, in yz. */
export const noised = (x: vec2) => {
  const i = vec2(floor(x))
  const f = vec2(fract(x))
  const u = vec2(f * f * f * (f * (f * 6 - 15) + 10))
  const du = vec2(30 * f * f * (f * (f - 2) + 1))
  const h = corners(vec4(i.xyxy + vec4(0, 0, 1, 1)))
  const k = vec2(h.yz - h.x)
  const k4 = h.w - h.y - k.y

  return vec3(2 * (h.x + dot(k, u) + k4 * u.x * u.y) - 1, 2 * du * (k + k4 * u.yx))
}
export const twist = (q: vec2) => vec2(1.6 * q.x - 1.2 * q.y, 1.2 * q.x + 1.6 * q.y)
/** The mask and foothills erode on steep slopes. The peaks form sharp ridges where noise crosses zero. */
export const rangeNoise = (mask: vec2, hills: vec2, peaks: vec2, detail: number) => {
  let sums = vec3(0)
  // A shared loop keeps one copy of the noise and its derivatives in each terrain pass.
  for (let k = 0; k < 3; k += 1) {
    const sharp = k > 1
    const octaves = sharp ? (detail > 0.5 ? 9 : 6) : 4
    let q = vec2(k < 1 ? mask : sharp ? peaks : hills)
    let a = 0
    let b = sharp ? 0.55 : 1
    let d = vec2(0)
    let w = 1
    for (let i = 0; i < 9; i += 1) {
      if (i >= octaves) break
      const nd = noised(q)
      if (sharp) {
        const n = 1 - abs(nd.x)
        const ridge = n * n
        a += b * ridge * w
        w = clamp(ridge * 1.6, 0, 1)
        b *= 0.48
      } else {
        d = vec2(d + nd.yz)
        a += b * nd.x / (1 + dot(d, d))
        b *= 0.5
      }
      q = twist(q)
    }
    sums = vec3(sums.yz, a)
  }

  return sums
}
