// The buildings' solids as `houses` reads them, unpacked once from the rows after the stars (`scripts/pack-parts.mts`).
// Each view keeps them in a buffer it draws once: the flight in a row of `grove`, the 2D view in one of its own.
import { floor, fract, min, step, vec2, vec4 } from 'claude-code/shader'
import { STARS } from './flight'
import { STAR_FROM, STAR_ROWS } from './stars'

/** Boxes in the stave church. A house has four, right after them, and the pier the last three. */
export const CHURCH = 20
/** How many of the church's packed solids are both walls and the wider roof over them. So is a house's first. */
const WALLED = 6

/** Two texels a box. The even one: its middle along and across, half its length and half its width.
 * The odd one: its foot, the height of its walls or its eaves, and how steeply its roof falls across and along. */
export const solidAt = (cell: number) => {
  const turn = floor(cell / 2)
  const walled = turn < 2 * WALLED || (turn > CHURCH - 0.5 && turn < CHURCH + 1.5)
  const part = turn < 2 * WALLED ? floor(turn / 2) : turn - WALLED - (turn > CHURCH + 0.5 ? 1 : 0)
  const row = vec4(STARS.at(STAR_FROM + STAR_ROWS + min(floor(part / 2), 9)))
  const pair = vec2(part % 2 < 0.5 ? row.xy : row.zw)
  const low = vec4(floor(fract(pair.x / vec4(8388608, 131072, 4096, 128)) * vec4(64, 32, 32, 128)))
  const tall = vec4(floor(fract(pair.y / vec4(524288, 4096, 128, 32)) * vec4(128, 32, 4, 32)))
  const over = walled ? turn % 2 : 1
  const wider = walled ? over * 0.04 : 0
  const falls = tall.y * 0.25

  return vec4(cell % 2 < 0.5
    ? vec4(low.x * 0.02 - 0.52, tall.w * -0.02, low.yz * 0.02 + wider)
    : vec4(wider > 0 ? tall.x * 0.02 - 0.02 : low.w * 0.02 - 0.16, tall.x * 0.02 + (1 - over) * 0.04 * falls, over * falls * vec2(step(1.5, tall.z), tall.z % 2)))
}
