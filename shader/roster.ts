// The list of figures `cast` places, by number: 0 to 2 the boats, 3 and 4 the eagles, 5 to 7 the rams, 8 the snow leopard,
// 9 the hut, 10 to 12 the climbers, 13 the flag, 14 and 15 the fishers, 16 to 19 the wolves, 20 a fox, 21 the bear,
// 22 to 28 the village by the lake, 29 to 37 the painted village on both banks of the river east of the lake, 38 to 41 its boats,
// 42 to 47 the houses along the lake's far shore east of the church, 48 to 53 the houses on its near shore, 54 the second fox. Here are each kind's card and which figures stand at the water's edge.
import { exp, floor, fract, sin, vec2, vec4 } from 'claude-code/shader'
import { T } from './daylight'
import { heightsAt } from './heights'
import { riverZ, WATER } from './terrain'

export const CAST = 55

/** Where the land first stands out of the water at `x`, north of the river's line for `side` 1, south for -1. It reads the
 * height map, which holds the highest ground within a small reach, so the edge it finds lies about 0.03 toward the water and is moved back. */
export const shoreAt = (x: number, side: number) => {
  const mid = riverZ(x)
  let near = 0.3
  let far = 2.6
  let found = 0
  // 24 steps out from the line, then 5 halvings between the last two.
  for (let k = 0; k < 29; k += 1) {
    const at = k < 23.5 ? 0.3 + k * 0.1 : (near + far) * 0.5
    const dry = vec4(heightsAt(vec2(x, mid + side * at))).x > WATER + 0.003
    if (k < 23.5) {
      if (found < 0.5 && dry) {
        far = at
        near = at - 0.1
        found = 1
      }
    } else if (dry) {
      far = at
    } else {
      near = at
    }
  }

  return vec2(x, mid + side * (far + 0.03))
}

/** Each kind's card, in its own units: left, right, bottom, top. A boat, an eagle, a building, a climber or the flag, a fisher
 * with its rod, and one card for every beast, with room to tip with the slope. */
export const cardOf = (k: number) =>
  vec4(k < 0.5 ? vec4(-0.36, 0.36, -0.56, 0.84) : k < 1.5 ? vec4(-1.25, 1.25, -0.75, 1.1) : k > 3.5 && k < 4.5 ? vec4(-0.68, 0.7, -0.05, 1.62)
    : k > 4.5 && k < 6.5 ? vec4(-0.52, 0.62, -0.06, 1.3) : k > 6.5 && k < 7.5 ? vec4(-0.45, 1.7, -0.15, 1.85) : vec4(-1.3, 1, -0.6, 1.3))

/** The meadow `back` behind the lake's far shore at `x`: the water's edge as `terrain` floods the valley, which widens into the lake left of the middle. */
export const farBank = (x: number, back: number) => {
  const q = (x + 2.5) / 2.2

  return riverZ(x) + 1.35 * (1 + 1.3 * exp(-q * q)) + back
}

/** The bear's walk along the lake's far shore, west of the village. */
export const bearX = () => -3.4 + 0.45 * sin(T * 0.06)
/** Where figure `i` stands by the water: x its place along it, y the side of the river's line, 1 north, z whether it stands there
 * at all, w how far back from the edge. The fishers, the bear, the village in two rows with the stave church at its east end,
 * the painted village in turn on the north and the south bank, and the houses round the lake. */
export const shoreOf = (i: number) => {
  const j = i - 22
  const row = j < 2.5 ? 0 : 1
  const k = i - 42
  const m = i - 29

  return vec4(i < 15.5 ? vec4(-2.33 + 0.75 * (i - 14), 1, i > 13.5 ? 1 : 0, 0.012) : i < 21.5 ? vec4(bearX(), 1, i > 20.5 ? 1 : 0, 0.05)
    : j < 5.5 ? vec4(-2.45 + 0.5 * (j - 3 * row) - 0.25 * row, 1, 1, 0.4 - 0.26 * row) : i < 28.5 ? vec4(-1.12, 1, 1, 0.2) : i < 37.5 ? vec4(2.9 + 0.3 * m, 1 - 2 * (m - 2 * floor(m / 2)), 1, 0.14) : i < 41.5 ? vec4(0) : k < 5.5 ? vec4(-0.5 + 0.55 * k, 1, 1, 0.12 + 0.2 * fract(k * 0.37)) : vec4(-2.6 + 0.75 * (k - 6), -1, 1, 0.14))
}
