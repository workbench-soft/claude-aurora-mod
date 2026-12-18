// Noise for every engine: hashes, value noise, fractal sums, and the eroded and ridged noise the terrain is made of.
import { abs, clamp, dot, floor, fract, mix, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'

/** 0 below zero, 1 above, with a hair of softening. */
export const step01 = (v: number) => smoothstep(0, 0.001, v)
export const hash1 = (x: number) => fract(sin(x * 127.1) * 43758.5453)
export const hash2 = (v: vec2) => fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453)
export const noise1 = (x: number) => {
  const i = floor(x)
  const f = fract(x)

  return mix(hash1(i), hash1(i + 1), f * f * (3 - 2 * f))
}
export const noise2 = (v: vec2) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * (3 - 2 * f))
  const a = hash2(i)
  const b = hash2(vec2(i + vec2(1, 0)))
  const c = hash2(vec2(i + vec2(0, 1)))
  const d = hash2(vec2(i + vec2(1, 1)))

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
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
  const a = hash2(i)
  const b = hash2(vec2(i + vec2(1, 0)))
  const c = hash2(vec2(i + vec2(0, 1)))
  const d = hash2(vec2(i + vec2(1, 1)))
  const k1 = b - a
  const k2 = c - a
  const k4 = a - b - c + d

  return vec3(2 * (a + k1 * u.x + k2 * u.y + k4 * u.x * u.y) - 1, 2 * du.x * (k1 + k4 * u.y), 2 * du.y * (k2 + k4 * u.x))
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
