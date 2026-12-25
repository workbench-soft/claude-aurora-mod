// Noise read from a texture: fractal noise drawn once into a small tile that repeats, so the
// engines that run every frame pay one read where the sum of octaves would cost sixteen hashes.
import { buffer, floor, fract, mix, mod, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { hash2 } from '../shader/noise'

/** How many units of noise one tile holds before it repeats. */
const TILE = 8

/** Value noise whose lattice wraps every `period` cells, so the tile's edges meet. */
const wrapped = (v: vec2, period: number) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * (3 - 2 * f))
  const at = (o: vec2) => hash2(vec2(mod(vec2(i + o), vec2(period)) + period))

  return mix(mix(at(vec2(0, 0)), at(vec2(1, 0)), u.x), mix(at(vec2(0, 1)), at(vec2(1, 1)), u.x), u.y)
}

/** Four octaves, as `fbm2` sums them, drawn once. */
export const fbmTile: Buffer = buffer({ once: true, size: [256, 256], filter: 'linear', wrap: 'repeat' }, p => {
  let s = 0
  let a = 0.5
  let period = TILE
  for (let i = 0; i < 4; i += 1) {
    s += a * wrapped(vec2(p.uv * period), period)
    period *= 2
    a *= 0.5
  }

  return vec4(s, s, s, 1)
})

/** Fractal noise at `v`, 0 to 1, read from the tile. For the engines that run every frame. */
export const cloud2 = (v: vec2) => vec4(fbmTile.sample(vec2(v / TILE))).x
