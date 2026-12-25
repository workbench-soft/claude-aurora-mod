// The aurora: curtains of folded noise raymarched in perspective, so they curve
// away into the distance. Tonight's weather sets their strength and colors.
import { abs, buffer, clamp, cos, exp, fract, mix, normalize, pow, sin, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { T } from './daylight'
import { DIP } from './drift'
import { AHEAD } from './flight'
import { hash2 } from './noise'
import { AURORA_HUE } from './weather'

// The folded noise behind the curtains, after the well known triangle-noise aurora.
const tri = (x: number) => clamp(abs(fract(x) - 0.5), 0.01, 0.49)
const tri2 = (p: vec2) => vec2(tri(p.x) + tri(p.y), tri(p.y + tri(p.x)))
const rot = (p: vec2, a: number) => vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a))
const folds = (start: vec2) => {
  let p = rot(start, start.x * 0.06)
  let bp = vec2(p)
  let z = 1.8
  let z2 = 2.5
  let rz = 0
  for (let i = 0; i < 5; i += 1) {
    const dg = rot(vec2(tri2(vec2(bp * 1.85)) * 0.75), T * 0.06)
    p = vec2(p - dg / z2)
    bp = vec2(bp * 1.3)
    z2 *= 0.45
    z *= 0.42
    p = vec2(p * (1.21 + (rz - 1) * 0.02))
    rz += tri(p.x + tri(p.y)) * z
    p = vec2(-(p.x * 0.95534 - p.y * 0.29552), -(p.x * 0.29552 + p.y * 0.95534))
  }

  return clamp(1 / pow(rz * 29, 1.3), 0, 0.55)
}

/** Green below, and a top that runs from green through purple to red as the night's hue rises. */
const tint = (i: number) =>
  vec3(sin(vec3(1 - 2.15 + AURORA_HUE * 0.9, 1 + 0.5, 1 - 1.2 - AURORA_HUE * 0.6) + i * mix(0.06, 0.11, AURORA_HUE)) * 0.5 + 0.5)

export const aurora: Buffer = buffer({ scale: 0.17, filter: 'linear' }, p => {
  const q = vec2((p.point.x - size.x * 0.5) / size.y, p.point.y / size.y + DIP - 0.2)
  const aim = vec3(normalize(vec3(q.x, q.y + 0.1, 0.8)))
  // The curtains hang in the world, so they turn as the camera does.
  const rd = vec3(aim.x * AHEAD.z + aim.z * AHEAD.x, aim.y, aim.z * AHEAD.z - aim.x * AHEAD.x)
  // Below this line the far ranges hide the sky.
  if (rd.y < 0.01 || p.uv.y < 0.34) {
    return vec4(0)
  }
  let sum = vec4(0)
  let avg = vec4(0)
  const jitter = hash2(p.pixel) * 0.006
  for (let i = 0; i < 26; i += 1) {
    const depth = (0.8 + pow(i * 1.85, 1.4) * 0.002) / (rd.y * 2 + 0.4) - jitter * smoothstep(0, 15, i)
    const at = vec2(rd.z * depth - 6.7 + T * 0.012, rd.x * depth)
    const glow = folds(at)
    avg = vec4(mix(avg, vec4(tint(i) * glow, glow), 0.5))
    sum = vec4(sum + avg * exp(-i * 0.115 - 2.2) * smoothstep(0, 5, i))
  }
  const fade = clamp(rd.y * 15 + 0.4, 0, 1)

  return vec4(clamp(sum * fade * 2.6, 0, 1))
})
