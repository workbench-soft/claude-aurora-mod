// The buildings' solids, their shapes and where each stands, unpacked once from the rows after the stars (`scripts/pack-parts.mts`).
// Each view keeps them in one row of texels it draws once: the flight in a row of `grove`, the 2D view in one of its own.
//   the first cells: two a solid. The even one: its middle along and across, half its length and half its width.
//   The odd one: its foot, the height of its walls or its eaves, and how steeply its roof falls across and along.
//   then two a shape: its first solid, how many it has, its scale and its height; half its length and half its width, and how many
//   of its first solids are walls with a wider roof over them
import { vec4 } from 'claude-code/shader'
import { STAR_FROM, STAR_ROWS } from './stars'
import { STARS } from './ways'

/** What scripts/pack-parts.mts printed. */
const SOLID_COUNT = 37
const SHAPE_COUNT = 7
/** The most solids a building has: the church's. */
export const MOST = 20
/** The first cell of the shapes, and past them all. */
export const SHAPE_FROM = 2 * SOLID_COUNT
export const SOLID_CELLS = SHAPE_FROM + 2 * SHAPE_COUNT

export const solidAt = (cell: number) => {
  const row = vec4(STARS.at(STAR_FROM + STAR_ROWS + cell))

  return vec4(cell > SHAPE_FROM - 0.5 ? row * (cell % 2 < 0.5 ? vec4(1, 1, 0.01, 0.02) : vec4(0.02, 0.02, 1, 1))
    : row * (cell % 2 < 0.5 ? vec4(0.02) : vec4(0.02, 0.02, 0.25, 0.25)))
}
