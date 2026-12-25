// The list of figures `cast` places, by number: 0 to 2 the lake's sailing boats, 3 and 4 the eagles, 5 to 7 the rams, 8 the snow
// leopard, 9 the hut, 10 to 12 the climbers, 13 the flag, 14 and 15 the fishers, 16 to 19 the wolves, 20 a fox, 21 the bear,
// 22 to 33 the houses along the village's road, 34 to 39 the cabins on posts at the water, 40 the stave church, 41 to 46 the farms
// east on the same road, 47 the boathouse, 48 a fishing boat at the pier, 49 the pier's stem and 50 its head, 51 and 52 the rowing
// boats, 53 the fishing boat on the river, 54 the second fox. A later one is drawn over an earlier one, so the rowing boats come after the pier. `placed` draws 0 to 4 last. Here are each kind's card and where each building and moored boat stands.
import { cos, fract, normalize, sin, vec2, vec4 } from 'claude-code/shader'
import { roadZ } from './roads'
import { HEADLAND } from './terrain'

export const CAST = 55

/** Each kind's card, in its own units: left, right, bottom, top. A building's is in `placed`. The leopard and the fox have long tails, and each
 * beast has room to tip with the slope. An eagle, a person with a rod, a fishing boat and a sailing boat with their mirror images. */
export const cardOf = (k: number) =>
  vec4(k > 8 ? vec4(-0.6, 0.6, -0.3, 0.45) : k > 7 ? vec4(-0.42, 0.42, -0.6, 1.02) : k > 6 ? vec4(-0.65, 0.65, -0.35, 0.74) : k > 5 ? vec4(-0.5, 1.4, -0.02, 1.05) : k > 4 ? vec4(-1, 1, -0.45, 0.58)
    : k % 2 > 0.5 ? vec4(-1.2, 0.85, -0.25, 0.8) : vec4(-0.75, 0.9, -0.25, 1.1))

/** Beside the road at `x`, `off` up the slope from its middle: the spot, and the way the road runs there. */
const beside = (x: number, off: number) => vec4(x, roadZ(x) + off, vec2(normalize(vec2(0.2, roadZ(x + 0.1) - roadZ(x - 0.1)))))
/** Where building or moored boat `i` stands, as x and z, and the way its long side runs. */
export const homeOf = (i: number) => {
  const j = i - 22
  const luck = fract(i * 0.37)
  // The cabins stand on the headland's rim with their gables to the lake, three on each side of the pier.
  const round = 3.14159 + 0.36 * (i - 34) + (i > 36 ? 0.9 : 0)
  const out = vec2(cos(round), sin(round))

  return vec4(i < 29 ? beside(-2.78 + 0.37 * j + (j > 3 ? 0.12 : 0), 0.15 + 0.03 * luck)
    : i < 34 ? beside(-2.6 + 0.36 * (j - 7) + (j > 8 ? 0.14 : 0), -0.16 - 0.03 * luck)
    : i < 40 ? vec4(HEADLAND.xy + HEADLAND.zw * out * 0.93, out)
    : i < 41 ? vec4(-1.2, 11.5, 0.95, 0.31)
    : i < 47 ? beside(3 + 0.36 * (i - 41), 0.17 - 0.34 * (i % 2))
    : i < 48 ? vec4(-2.15, 10.35, 0.2, 0.985) : i < 49 ? vec4(-1.95, 10, 1, 0)
    // The pier's stem runs slantwise from the lane's end, so both the 2D view and Parked see its length. Its head lies across the end.
    : i < 50 ? vec4(-1.6, 10, 0.5, -0.866) : vec4(-1.7, 9.75, 1, 0))
}
