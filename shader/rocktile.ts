// A tile of jointed rock that repeats, drawn once. `rock` reads it in place of noise worked out for every pixel.
//   rockTile: x and y the slope of the rock's height across the tile, z the height, w a soft noise
import { abs, buffer, clamp, dot, floor, fract, length, mix, mod, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { hash2 } from './noise'

/** Value noise whose lattice wraps every `period` cells, so the tile's edges meet. */
const wrapped = (v: vec2, period: number) => {
  const i = vec2(floor(v))
  const f = vec2(fract(v))
  const u = vec2(f * f * (3 - 2 * f))
  const at = (o: vec2) => hash2(vec2(mod(vec2(i + o), vec2(period)) + period))

  return mix(mix(at(vec2(0, 0)), at(vec2(1, 0)), u.x), mix(at(vec2(0, 1)), at(vec2(1, 1)), u.x), u.y)
}
const softTile = (uv: vec2) =>
  0.5 * wrapped(vec2(uv * 4), 4) + 0.25 * wrapped(vec2(uv * 8), 8) + 0.125 * wrapped(vec2(uv * 16), 16) + 0.125 * wrapped(vec2(uv * 32), 32)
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
/** The rock's height: three sizes of blocks, and two fine octaves of creases. */
const rockHeight = (uv: vec2) => {
  const w = vec2(uv + 0.03 * (vec2(softTile(uv), softTile(vec2(uv + 0.5))) - 0.5))
  const fine = 0.06 * abs(2 * wrapped(vec2(w * 48), 48) - 1) + 0.04 * abs(2 * wrapped(vec2(w * 96), 96) - 1)

  return 0.5 * blocks(vec2(w * 5), 5) + 0.27 * blocks(vec2(w * 11 + 0.5), 11) + 0.13 * blocks(vec2(w * 24), 24) + fine
}

export const TILE = 512
export const rockTile: Buffer = buffer({ once: true, size: [TILE, TILE], filter: 'mipmap', wrap: 'repeat', float: 16 }, p => {
  const e = 1 / TILE
  const h = rockHeight(p.uv)

  return vec4((rockHeight(vec2(p.uv + vec2(e, 0))) - h) / e, (rockHeight(vec2(p.uv + vec2(0, e))) - h) / e, h, softTile(vec2(p.uv + 0.25)))
})
