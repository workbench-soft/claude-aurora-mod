// The sheet of small pictures the figures are drawn from: a row for each kind of `bodies`, 8 pictures a row. It is drawn on the first
// frame only, so each body can be as fine as it needs to be. Each view keeps it where its `sheet` says, and `picture` reads it.
// A texel holds the way the body faces there, x across and y up, then its tone, all times w, the cover.
import { floor, min, normalize, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { bodyAt, coatOf, furred } from './bodies'

/** One picture in texels, and how many texels a body's length takes. */
export const PLATE = vec2(150, 72)
/** The sheet's size: 8 pictures across, 12 kinds up. */
export const PLATES = vec2(1200, 864)
export const DOTS = 65
/** Where a picture's lower left corner lies on the body, by its row: an eagle's wings and a rowing boat's near side reach below it. */
export const cornerOf = (row: number) => vec2(-1.2, (row > 4 && row < 6) || (row > 8 && row < 10) ? -0.5 : row > 5 && row < 7 ? -0.02 : -0.06)

/** The texel `cell` of the sheet: a ray through the body, and what it meets. */
export const plateAt = (cell: vec2) => {
  const row = floor(cell.y / PLATE.y)
  const frame = floor(cell.x / PLATE.x)
  const at = vec2(((cell - vec2(frame, row) * PLATE + 0.5) / DOTS + cornerOf(row)) * 100)
  // The people's pictures lie further right: the fisher's rod is long.
  const x = at.x + (row > 5 && row < 7 ? 77 : 0)
  // It starts just before the body: a boat seen end on is long.
  let z = row > 6 ? 64 : 24
  let near = 99
  let hit = vec2(0)
  let slope = vec3(0)
  for (let k = 0; k < 18; k += 1) {
    // The last three reads, each a little to one side, give the slope.
    const e = vec3(k > 14 && k < 16 ? 0.5 : 0, k > 15 && k < 17 ? 0.5 : 0, k > 16 ? 0.5 : 0)
    const d = vec2(bodyAt(vec3(vec3(x, at.y, z) + e), row, frame))
    if (k < 15) {
      near = min(near, d.x)
      hit = vec2(d)
      z -= k < 14 ? d.x * 0.95 : 0
    } else {
      slope = vec3(slope + e * (d.x - hit.x))
    }
  }
  // The edge is as soft as a texel, and there the body faces sideways.
  const cover = smoothstep(1.1, 0.1, near)
  const n = vec3(normalize(slope + vec3(0, 0, 0.0001)))

  return vec4(vec4(n.xy, furred(row) ? coatOf(vec3(x, at.y, z), row, frame) : hit.y, 1) * cover)
}
