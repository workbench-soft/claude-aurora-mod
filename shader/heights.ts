// The land's height seen from above, drawn once and fixed in the world. The planes of `strata` turn with the
// camera, so a knife edge falls between their samples differently each frame and a summit would bob. Here each
// point holds the highest ground within a small reach, so some sample always stands on a crest's full height.
//   heights: x and z the highest ground in 2 by 2 points, as eighths and the rest, so 16 bits hold it finely near
//   the camera; y the highest in 3 by 3 points, w in 4 by 4
// The rows past the map hold the figures' pictures (`plates`, `sheet`).
import { buffer, floor, max, mix, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { ATLAS_CORNER, ATLAS_SPAN, mapped, PLAIN } from './atlas'
import { plateAt } from './plates'
import { ground } from './terrain'

export const HEIGHTS_SIZE = vec2(1200, 1280)
/** One point of the map, in world units. */
export const HEIGHTS_STEP = ATLAS_SPAN.x / 1200

export const heights: Buffer = buffer({ once: true, size: [1200, 1928], float: 16, filter: 'linear' }, p => {
  if (p.cell.y > HEIGHTS_SIZE.y - 0.5) {
    return plateAt(vec2(p.cell - vec2(0, HEIGHTS_SIZE.y)))
  }
  const at = vec2(ATLAS_CORNER + ((p.cell + 0.5) / HEIGHTS_SIZE) * ATLAS_SPAN)
  let two = -1000
  let three = -1000
  let four = -1000
  for (let k = 0; k < 16; k += 1) {
    const i = k - 4 * floor(k / 4) - 1
    const j = floor(k / 4) - 1
    const g = ground(vec2(at + (vec2(i, j) * ATLAS_SPAN) / HEIGHTS_SIZE), 0)
    four = max(four, g)
    if (i > -0.5 && j > -0.5) {
      three = max(three, g)
      if (i < 1.5 && j < 1.5) {
        two = max(two, g)
      }
    }
  }

  const eighths = floor(two * 8) / 8

  return vec4(eighths, three, two - eighths, four)
})

/** The reaches are centred half a point past their own point: read them there. Past the map, the level plain. */
export const heightsAt = (xz: vec2) => {
  const wide = vec4(heights.sample(vec2(((xz - ATLAS_CORNER) / ATLAS_SPAN - 0.5 / HEIGHTS_SIZE) * vec2(1, 1280 / 1928)), 0))

  return vec4(mix(vec3(PLAIN), vec3(wide.x + wide.z, wide.yw), mapped(xz)), 0)
}
