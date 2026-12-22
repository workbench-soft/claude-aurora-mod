// Where the people and the beasts of the flight live, picked from the land's heights and slopes: the village on the gentle
// slope of the lake's far shore, between the two waterfalls and clear of both, the hut on a shelf under the saddle, the climb from it along
// the saddle's ridge to the left summit, and the climb's clock. `cast` places each figure, `grove` keeps the clearings free.
import { clamp, floor, fract, length, min, mix, smoothstep, vec2 } from 'claude-code/shader'
import { DAY, DAY_NO, PHASE, DAY_START } from './daylight'
import { ground, riverZ, WATER } from './terrain'

/** The left summit, where the flag goes, and the climbers' hut. */
export const SUMMIT = vec2(-3.31, 13.69)
export const HUT = vec2(-1, 12.3)
/** The middle of the village. */
export const VILLAGE = vec2(-1.8, 11.25)

/** Where the land first stands out of the water at `x`, north of the river's line for `side` 1, south for -1. */
export const shoreAt = (x: number, side: number) => {
  const mid = riverZ(x)
  let near = 0.3
  let far = 2.6
  let found = 0
  // 24 steps out from the line, then 5 halvings between the last two: one loop, since the land is written out at each call.
  for (let k = 0; k < 29; k += 1) {
    const at = k < 23.5 ? 0.3 + k * 0.1 : (near + far) * 0.5
    const dry = ground(vec2(x, mid + side * at), 0) > WATER + 0.003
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

  return vec2(x, mid + side * far)
}

// A climb takes six days: four of climbing by daylight, camped at night, a day at the top with the flag, and a day down.
const CLIMB_DAY = DAY_NO - 6 * floor(DAY_NO / 6)
const WALK = smoothstep(0.28, 0.72, PHASE)
/** How far up the leader is, 0 at the hut and 1 at the summit. */
export const CLIMBED = CLIMB_DAY < 3.5 ? (CLIMB_DAY + WALK) / 4 : CLIMB_DAY < 4.5 ? 1 : 1 - WALK
/** 1 while the climbers walk, -1 on the way down, 0 in camp. */
export const CLIMBING = CLIMB_DAY > 4.5 ? -(PHASE > 0.28 && PHASE < 0.72 ? 1 : 0) : CLIMB_DAY < 3.5 && PHASE > 0.28 && PHASE < 0.72 ? 1 : 0
/** The flag: it goes up over 20 seconds once the leader stands on the top, and stays till the next climb. */
export const FLAG = clamp(((CLIMB_DAY - 3 + PHASE - 0.72) * DAY) / 20, 0, 1)
/** Whether the flag stands at time `t`: the flight rounds it on every other lap then. */
export const flagUpAt = (t: number) => {
  const day = floor(t / DAY + DAY_START)
  const n = day - 6 * floor(day / 6)

  return n > 3.5 || (n > 2.5 && fract(t / DAY + DAY_START) > 0.73)
}

/** A point `u` of the way up the climb: the hut, up to the saddle, west along its ridge, and the last steep rise to the summit. */
export const climbAt = (u: number) => {
  const s = clamp(u, 0, 1) * 4
  const a = vec2(s < 1 ? HUT : s < 2 ? vec2(-1.5, 13.38) : s < 3 ? vec2(-2.2, 13.5) : vec2(-2.78, 13.57))
  const b = vec2(s < 1 ? vec2(-1.5, 13.38) : s < 2 ? vec2(-2.2, 13.5) : s < 3 ? vec2(-2.78, 13.57) : SUMMIT)

  return vec2(mix(a, b, s - min(floor(s), 3)))
}

/** 1 where a tree may grow, 0 in the village and at the hut. */
export const clearing = (at: vec2) =>
  smoothstep(0.85, 1.1, length(vec2((at - VILLAGE) / vec2(1, 0.5)))) * smoothstep(0.16, 0.26, length(vec2(at - HUT)))
