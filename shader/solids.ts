// The buildings' solids, their shapes and where each stands, unpacked once from the rows after the stars (`scripts/pack-parts.mts`).
// Each view keeps them in one row of texels it draws once: the flight in a row of `grove`, the 2D view in one of its own.
//   the first cells: two a solid. The even one: its middle along and across, half its length and half its width.
//   The odd one: its foot, the height of its walls or its eaves, and how steeply its roof falls across and along.
//   then two a shape: its first solid, how many it has, its scale and its height; half its length and half its width.
import { floor, vec2, vec4 } from 'claude-code/shader'
import { partsAt, SHAPE_COUNT, SOLID_COUNT } from './roster'
import { STAR_FROM, STAR_ROWS } from './stars'

/** The most solids a building has: the church's. */
export const MOST = 20
/** The first cell of the shapes, and past them all. */
export const SHAPE_FROM = 2 * SOLID_COUNT
export const SOLID_CELLS = SHAPE_FROM + 2 * SHAPE_COUNT

export const solidAt = (cell: number) => {
  const { a, b } = partsAt(STAR_FROM + STAR_ROWS + floor(cell / 2))
  const odd = cell % 2 > 0.5
  if (cell >= SHAPE_FROM) {
    return vec4(odd ? vec4(a.w, b.w, 0, 0) * 0.02 : vec4(a.x, b.x, a.y * 0.01, a.z * 0.02))
  }
  // The packer marks a rail or gable with 30. Give its edge the same 0.004 width as before.
  const width = vec2(a.xy + (a.x < 30 ? vec2(0) : vec2(-29.8, 0.2)))

  return vec4(odd ? vec4(a.zw, b.zw) * vec4(0.02, 0.01, 0.25, 0.25) : vec4(b.xy, width) * 0.02)
}
