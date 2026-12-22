// Where the people and the beasts of the flight live: the shore, the climb from the hut to the left summit and its clock,
// and the clearings where no tree grows. `cast` places each figure, `grove` keeps the clearings free.
import { clamp, floor, fract, length, min, mix, smoothstep, vec2 } from 'claude-code/shader'
import { DAY, DAY_NO, PHASE } from './daylight'
import { ground, riverZ, WATER } from './terrain'

/** The left summit, where the flag goes, and the climbers' hut on its east face. */
export const SUMMIT = vec2(-3.31, 13.69)
export const HUT = vec2(-2.6, 12.9)

/** Where the land first stands out of the water at `x`, north of the river's line for `side` 1, south for -1. */
export const shoreAt = (x: number, side: number) => {
  const mid = riverZ(x)
  let near = 0.3
  let far = 2.5
  let found = 0
  for (let k = 0; k < 32; k += 1) {
    const at = 0.3 + k * 0.07
    if (found < 0.5 && ground(vec2(x, mid + side * at), 0) > WATER + 0.003) {
      far = at
      near = at - 0.07
      found = 1
    }
  }
  for (let k = 0; k < 5; k += 1) {
    const at = (near + far) * 0.5
    if (ground(vec2(x, mid + side * at), 0) > WATER + 0.003) {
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
  const day = floor(t / DAY + 0.02)
  const n = day - 6 * floor(day / 6)

  return n > 3.5 || (n > 2.5 && fract(t / DAY + 0.02) > 0.73)
}

/** A point `u` of the way up the climb: the hut, the gully, the ridge and the summit. */
export const climbAt = (u: number) => {
  const s = clamp(u, 0, 1) * 3
  const a = vec2(s < 1 ? HUT : s < 2 ? vec2(-2.85, 13.12) : vec2(-3.12, 13.42))
  const b = vec2(s < 1 ? vec2(-2.85, 13.12) : s < 2 ? vec2(-3.12, 13.42) : SUMMIT)

  return vec2(mix(a, b, s - min(floor(s), 2)))
}

/** The village on the lake's north shore: its middle, about 2 north of the river's line. */
export const VILLAGE_X = -3.2
/** 1 where a tree may grow, 0 in the village, at the hut and on the fishers' bank. */
export const clearing = (at: vec2) => {
  const v = vec2((at - vec2(VILLAGE_X, riverZ(VILLAGE_X) + 2)) / vec2(1.5, 0.65))
  const f = vec2((at - vec2(1.9, riverZ(1.9) + 0.85)) / vec2(0.6, 0.3))

  return smoothstep(0.85, 1.1, length(v)) * smoothstep(0.18, 0.28, length(vec2(at - HUT))) * smoothstep(0.8, 1.1, length(f))
}
