// A tile of jointed rock that repeats, drawn once. `rock` reads it in place of noise worked out for every pixel.
//   rockTile: x and y the slope of the rock's height across the tile, z the height, w a soft noise
import { abs, buffer, clamp, dot, floor, fract, length, max, mod, pow, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { blended, corners, hash2 } from './noise'

/** Value noise whose lattice wraps every `period` cells, so the tile's edges meet. */
const wrapped = (v: vec2, period: number) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * (3 - 2 * f))

  return blended(corners(vec2(mod(vec2(i.x + vec2(0, 1)), vec2(period)) + period), vec2(mod(vec2(i.y + vec2(0, 1)), vec2(period)) + period)), u)
}
/** Two soft noises, at `uv` and half a tile off. The loops here stand for a row of calls: an engine copies a function's code at every call. */
const softTiles = (uv: vec2) => {
  let sum = vec2(0)
  for (let k = 0; k < 8; k += 1) {
    const octave = k % 4
    const half = k > 3 ? 1 : 0
    const cells = pow(2, octave + 2)
    sum = vec2(sum + vec2(1 - half, half) * wrapped(vec2((uv + 0.5 * half) * cells), cells) * max(2 / cells, 0.125))
  }

  return sum
}
/** Blocks of rock between joints: 0 in a joint, flat on top of a block, each block tilted its own way. */
const blocks = (v: vec2, period: number) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  let d1 = 9
  let d2 = 9
  let top = 1
  for (let k = 0; k < 9; k += 1) {
    const cell = vec2(k - 3 * floor(k / 3) - 1, floor(k / 3) - 1)
    const id = vec2(mod(vec2(i + cell), vec2(period)) + period)
    const c = vec2(cell + vec2(hash2(id), hash2(vec2(id + 17.3))) * 0.8 + 0.1 - f)
    const d = length(c)
    if (d < d1) {
      d2 = d1
      d1 = d
      top = 0.7 + 0.6 * dot(vec2(vec2(hash2(vec2(id + 5.1)), hash2(vec2(id + 9.7))) - 0.5), c)
    } else if (d < d2) {
      d2 = d
    }
  }

  return clamp((d2 - d1) * 2.5, 0, 1) * top
}
export const TILE = 512
export const rockTile: Buffer = buffer({ once: true, size: [TILE, TILE], filter: 'mipmap', wrap: 'repeat', float: 16 }, p => {
  // The height at the texel, one to the right and one up, in turn: three sizes of blocks, and two fine octaves of creases.
  let high = vec3(0)
  let soft = 0
  for (let n = 0; n < 3; n += 1) {
    const lane = vec3(n < 1 ? 1 : 0, n % 2, n > 1 ? 1 : 0)
    const uv = vec2(p.uv + lane.yz / TILE)
    const tiles = vec2(softTiles(uv))
    const w = vec2(uv + 0.03 * (tiles - 0.5))
    let h = 0
    for (let k = 0; k < 5; k += 1) {
      if (k < 3) {
        const cells = k < 1 ? 5 : k < 2 ? 11 : 24
        h += blocks(vec2(w * cells + 0.5 * (k % 2)), cells) * (k < 1 ? 0.5 : k < 2 ? 0.27 : 0.13)
      } else {
        h += abs(2 * wrapped(vec2(w * (k * 48 - 96)), k * 48 - 96) - 1) * (0.12 - 0.02 * k)
      }
    }
    high = vec3(high + h * lane)
    soft = n < 1 ? tiles.x : soft
  }

  return vec4((high.yz - high.x) * TILE, high.x, soft)
})
