// Noise for every engine: hashes, value noise, fractal sums, and the eroded and ridged noise the terrain is made of.
import { abs, clamp, dot, floor, fract, mix, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'

/** 0 below zero, 1 above, with a hair of softening. */
export const step01 = (v: number) => smoothstep(0, 0.001, v)
export const hash1 = (x: number) => fract(sin(x * 127.1) * 43758.5453)
export const hash2 = (v: vec2) => fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453)
/** The hashes of a lattice cell's four corners in one go: an engine copies a function's code at every call, so four calls take four times the room. */
export const corners = (x: vec2, y: vec2) => {
  const a = vec2(x * 127.1)
  const b = vec2(y * 311.7)

  return vec4(fract(vec4(sin(vec4(a.xyxy + b.xxyy))) * 43758.5453))
}
/** The four corners' values blended at `u` in the cell. */
export const blended = (h: vec4, u: vec2) => {
  const row = vec2(mix(h.xy, h.zw, u.y))

  return mix(row.x, row.y, u.x)
}
export const noise1 = (x: number) => {
  const i = floor(x)
  const f = fract(x)

  return mix(hash1(i), hash1(i + 1), f * f * (3 - 2 * f))
}
export const noise2 = (v: vec2) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * (3 - 2 * f))

  return blended(corners(vec2(i.x + vec2(0, 1)), vec2(i.y + vec2(0, 1))), u)
}
export const fbm2 = (v: vec2) => {
  let s = 0
  let a = 0.5
  let q = vec2(v)
  for (let i = 0; i < 4; i += 1) {
    s += a * noise2(q)
    q = vec2(q.x * 2.03 + 1.7, q.y * 2.03 - 0.9)
    a *= 0.5
  }

  return s
}
/** Value noise from -1 to 1 with its two derivatives, in yz. */
export const noised = (x: vec2) => {
  const i = vec2(floor(x))
  const f = vec2(fract(x))
  const u = vec2(f * f * f * (f * (f * 6 - 15) + 10))
  const du = vec2(30 * f * f * (f * (f - 2) + 1))
  const h = vec4(corners(vec2(i.x + vec2(0, 1)), vec2(i.y + vec2(0, 1))))
  const k = vec2(h.yz - h.x)
  const k4 = h.w - h.y - k.y

  return vec3(2 * (h.x + dot(k, u) + k4 * u.x * u.y) - 1, 2 * du * (k + k4 * u.yx))
}
export const twist = (q: vec2) => vec2(1.6 * q.x - 1.2 * q.y, 1.2 * q.x + 1.6 * q.y)
/** Fractal noise whose octaves fade where the slope beneath is steep, as erosion carves valleys. */
export const eroded = (start: vec2, octaves: number) => {
  let q = vec2(start)
  let a = 0
  let b = 1
  let d = vec2(0)
  for (let i = 0; i < 4; i += 1) {
    if (i < octaves) {
      const nd = noised(q)
      d = vec2(d + nd.yz)
      a += b * nd.x / (1 + dot(d, d))
      b *= 0.5
      q = twist(q)
    }
  }

  return a
}
/** One octave of ridged noise: sharp crests where the noise crosses zero. */
const crest = (q: vec2) => {
  const n = 1 - abs(noised(q).x)

  return n * n
}
/** Ridged noise, each octave weighted by the one above; `detail` adds 3 fine octaves for shading. */
export const ridged = (start: vec2, detail: number) => {
  let q = vec2(start)
  let a = 0
  let b = 0.55
  let w = 1
  for (let i = 0; i < 9; i += 1) {
    if (i < 6 || detail > 0.5) {
      const n = crest(q)
      a += b * n * w
      w = clamp(n * 1.6, 0, 1)
      b *= 0.48
      q = twist(q)
    }
  }

  return a
}
