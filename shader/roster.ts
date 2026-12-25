// The list of figures `cast` places, by number: 0 to 2 the lake's sailing boats, 3 and 4 the eagles, 5 to 7 the rams, 8 the snow
// leopard, 9 the hut, 10 to 12 the climbers, 13 the flag, 14 and 15 the fishers, 16 to 19 the wolves, 20 a fox, 21 the bear,
// 22 to 33 the houses along the village's road, 34 to 39 the cabins on posts at the water, 40 to 45 the farms east on the same road.
// From 46 on they stand on the plots of `scripts/pack-parts.mts`: 46 the stave church, 47 the boathouse, 48 the town hall, 49 the smithy,
// 50 the stables, 51 the paddock, 52 to 56 more houses, 57 the pier's stem and 58 its head, 59 a fishing boat, 60 and 61 the rowing boats,
// 62 a boat pulled up on land, 63 to 65 the carved gods, 66 the flag before the hall. Then 67 and 68 the horses, 69 the fishing boat
// on the river and 70 the second fox. The finds start at 71. The homes, 22 to 68, are drawn from the farthest to the nearest (`placed`), and 0 to 4 last.
import { clamp, cos, floor, fract, normalize, PI, sin, vec2, vec3, vec4 } from 'claude-code/shader'
import { roadZ } from './roads'
import { STAR_FROM, STAR_ROWS } from './stars'
import { STARS } from './ways'
import { HEADLAND } from './terrain'

export const CAST = 81
/** How many of them, from 22 on, keep their place: the buildings, the moored boats, the statues and the horses' paddock. */
export const HOMES = 47
/** Each solid and shape takes one table row. The limbs and plots follow. */
export const SOLID_COUNT = 55
export const SHAPE_COUNT = 8
export const LIMB_ROW = STAR_FROM + STAR_ROWS + SOLID_COUNT + SHAPE_COUNT
const PLOT_ROW = LIMB_ROW + 24

/** The two signed values in each lane, in tenths and thousandths (`pack-parts.mts`). */
export const partsAt = (row: number) => {
  const packed = STARS.at(row)
  const a = vec4(floor(packed * 10 + 0.5))
  const b = vec4(floor(packed * 1000 + 0.5) - a * 100)

  return { a, b }
}

/** Each kind's card, in its own units: left, right, bottom, top. A building's is in `placed`. The leopard, the fox and the horse have long tails, and each
 * beast has room to tip with the slope. An eagle, a person with a rod, a fishing boat and a sailing boat with their mirror images. */
export const cardOf = (k: number, frame: number) =>
  vec4(k > 10 ? (frame < 3 || frame === 6 ? vec4(-0.35, 0.35, -0.06, 1.04) : vec4(-0.56, 0.56, -0.06, frame === 7 ? 0.85 : frame === 3 ? 0.55 : 0.45))
    : k > 9 ? vec4(-0.9, 0.9, -0.25, 1.1) : k > 8 ? vec4(-0.6, 0.6, -0.3, 0.5) : k > 7 ? vec4(-0.43, 0.43, -0.6, 1.04) : k > 6 ? vec4(-0.65, 0.65, -0.35, 0.74)
    : k > 5 ? (frame === 7 ? vec4(-0.04, 0.58, -0.02, 1.04) : vec4(-0.4, frame > 4 ? 1.22 : 0.42, -0.02, 1.04))
    : k > 4 ? vec4(-1.06, 1.06, frame > 4 ? -0.51 : -0.36, frame > 0 && frame < 4 ? 0.62 : 0.35)
    : k % 2 > 0.5 ? vec4(-1.2, 0.85, -0.25, 0.8) : vec4(-0.75, 0.9, -0.25, 1.1))

/** Beside the road at `x`, `off` up the slope from its middle: the spot, and the way the road runs there. */
const beside = (x: number, off: number) => {
  let spots = vec3(0)
  for (let k = -1; k < 2; k += 1) {
    spots = vec3(spots.yz, roadZ(x + 0.1 * k))
  }

  return vec4(x, spots.y + off, normalize(vec2(0.2, spots.z - spots.x)))
}
/** Where building or moored boat `i` stands, as x and z, and the way its long side runs. */
export const homeOf = (i: number) => {
  const j = i - 22
  const luck = fract(i * 0.37)
  if (i < 34 || (i > 39 && i < 46)) {
    // Above the road, below it, and the farms on both sides.
    const x = i > 39 ? 3 + 0.36 * (i - 40) : i < 29 ? -2.78 + 0.37 * j + (j > 3 ? 0.12 : 0) : -2.6 + 0.36 * (j - 7) + (j > 8 ? 0.14 : 0)
    const off = i > 39 ? 0.17 - 0.34 * (i % 2) : (0.15 + 0.03 * luck) * (i < 29 ? 1 : -1)

    return beside(x, off)
  }
  // The cabins stand on the headland's rim with their gables to the lake, three on each side of the pier.
  const cabin = i < 40
  // The horses share the paddock's plot.
  const plot = vec4(STARS.at(PLOT_ROW + (cabin ? 0 : i > 66 ? 5 : i - 46)))
  const round = cabin ? PI + 0.36 * (i - 34) + (i > 36 ? 0.9 : 0) : plot.z
  const out = vec2(cos(round), sin(round))

  return vec4(HEADLAND.xy + (cabin ? HEADLAND.zw * out * 0.93 : plot.xy * 0.5), out)
}
/** Find `i`, from 71 on: its x and z in tens, what it is and its size, below 0 for one that comes only now and then (`specs/hidden-finds.md`). */
export const findOf = (i: number) => vec4(STARS.at(PLOT_ROW + i - 50))
/** What stands on plot `i`: the kind of building (`houses`). */
export const kindAtPlot = (i: number) => vec4(STARS.at(PLOT_ROW + clamp(i - 46, 0, 12))).w
