// The night sky's small lights: the real bright stars, a faint field of the stars too dim to list, and meteors,
// more of them on a shower night. The real stars come from `stars` (`scripts/pack-stars.mts`), as seen from 52.5 degrees north,
// and ride in the rows after the routes of the flight's `WAY` table.
import { abs, atan, clamp, cos, dot, exp, floor, fract, length, max, min, mix, mod, normalize, sin, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { T } from './daylight'
import { hash1, hash2, step01 } from './noise'
import { STARS } from './flight'
import { STAR_FROM, STAR_ROWS } from './stars'
import { SHOWER } from './weather'

/** Degrees a texel of the star map: 416 across the full bearing, 104 up to the zenith. */
const CELL = 360 / 416
const DEG = 57.29578

/** One texel of the star map, baked once: the star nearest the texel's middle. In 8 bits a lane: r its bearing from
 *  there, 1.75 degrees each way; g its height, 0.7 each way; b its magnitude from -1.5 to 9, 9 where no star is near;
 *  a its colour index B-V from -0.4 to 2. */
export const starTexel = (c: vec2) => {
  const here = vec2(vec2(c + 0.5) * CELL)
  let best = vec4(0.5, 0.5, 1, 0.4)
  let near = 0.4
  // A row holds three stars: each place times 4 with its light's top 2 bits, then the low bytes of the three lights.
  for (let i = 0; i < STAR_ROWS; i += 1) {
    const row = vec4(STARS.at(STAR_FROM + i))
    for (let k = 0; k < 3; k += 1) {
      const v = k < 1 ? row.x : k < 2 ? row.y : row.z
      const p = floor(v / 4)
      const light = (v - p * 4) * 256 + mod(floor(row.w / (k < 1 ? 65536 : k < 2 ? 256 : 1)), 256)
      const a = floor(p / 1024)
      let dx = (a / 4095) * 360 - here.x
      dx -= 360 * floor(dx / 360 + 0.5)
      const dy = (p - a * 1024) * (90 / 1023) - here.y
      const d = dx * dx * 0.5 + dy * dy
      if (d < near && abs(dx) < 1.75) {
        near = d
        best = vec4(dx / 3.5 + 0.5, dy / 1.4 + 0.5, floor(light / 16) / 105, mod(light, 16) / 15)
      }
    }
  }

  return best
}

/** Where a ray meets the star map: its bearing and height in degrees, and the texel there. */
export const starCell = (rd: vec3) => {
  const alt = atan(rd.y, max(length(vec2(rd.xz)), 0.0001)) * DEG
  const az = fract(atan(rd.x, rd.z) / 6.283185 + 1) * 360

  return vec4(az, alt, floor(min(az / CELL, 415)), floor(clamp(alt, 0, 89.9) / CELL))
}

/** The stars too faint to list: a few in each cell of a fine grid, dim, each twinkling at its own pace. */
const faint = (az: number, alt: number) => {
  const g = vec2(az * 2.25, alt * 2.25)
  const cell = vec2(floor(g))
  const h = hash2(cell)
  const w = fract(h * 113.7)
  const spot = vec2(fract(g) - 0.5 - (vec2(hash2(vec2(cell + 3.1)), hash2(vec2(cell + 7.7))) - 0.5) * 0.6)
  const star = step01(h - 0.9) * exp(-dot(spot, spot) * 90) * (0.06 + 0.3 * w * w * w) * (0.7 + 0.3 * sin(T * (1 + h * 3) + h * 50))
  return vec3(vec3(0.85, 0.9, 1) * star)
}

/** The stars at a point of the sky, `at` from `starCell`, with `t` the star map's texel there: the real star over the faint field.
 *  A brighter star is brighter and wider, and its tint runs from blue-white to orange with its colour index. Each twinkles a
 *  little, and they all fade into the haze low over the horizon. */
export const starLight = (at: vec4, t: vec4) => {
  const mag = t.b * 10.5 - 1.5
  // Points a degree covers: the lens puts 1.5 screen heights ahead.
  const d = vec2(vec2((at.z + 0.5) * CELL + (t.r - 0.5) * 3.5 - at.x, (at.w + 0.5) * CELL + (t.g - 0.5) * 1.4 - at.y) * ((1.5 * size.y) / DEG))
  const r = vec2(d.x * cos(at.y / DEG), d.y)
  const width = 0.55 + 0.22 * clamp(2 - mag, 0, 3.5)
  const glow = min(0.95 * exp(-0.387 * mag), 1.35) * exp(-dot(r, r) / (2 * width * width)) * (1 + 0.12 * sin(T * 2.3 + mag * 37 + t.a * 11))
  const tint = vec3(mix(vec3(0.75, 0.84, 1), vec3(1, 0.8, 0.58), smoothstep(0.15, 0.75, t.a)))

  return vec3((tint * glow + faint(at.x, at.y)) * smoothstep(1, 8, at.y))
}

/** A soft line from a meteor's head back along its tail. */
const meteor = (P: vec2, k: number, W: number) => {
  const period = 6 + k * 2.7
  const t = (T + k * 3.1) % period
  const n = floor((T + k * 3.1) / period)
  const start = vec2(W * (0.3 + 0.7 * hash1(n * 7.3 + k)), 0.6 + 0.35 * hash1(n * 3.1 + k * 5))
  const dir = vec2(normalize(vec2(-1, -0.35 - 0.3 * hash1(n + k * 9))))
  const head = vec2(start + dir * t * 0.75)
  const along = clamp(dot(vec2(head - P), dir), 0, 0.16)
  const gap = vec2(P - (head - dir * along))
  const line = exp(-dot(gap, gap) / 0.0000035) * (1 - along / 0.16)
  const life = smoothstep(0, 0.08, t) * smoothstep(0.75, 0.45, t)

  return line * life
}

/** Tonight's meteors: one to five at a time. */
export const meteors = (X: number, Y: number, W: number) => {
  let fall = 0
  for (let k = 0; k < 5; k += 1) {
    fall += meteor(vec2(X, Y), k, W) * clamp(SHOWER - k, 0, 1)
  }

  return vec3(vec3(0.9, 0.95, 1) * min(fall, 1))
}
