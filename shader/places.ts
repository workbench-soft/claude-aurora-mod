// Where the people and the beasts of the flight live, picked from the land's heights and slopes: the hut on a shelf under the saddle, the climb from it along
// the saddle's ridge to the left summit, and the climb's clock. `cast` places each figure, `grove` keeps the clearings free.
import { clamp, floor, fract, length, min, mix, smoothstep, vec2 } from 'claude-code/shader'
import { roads } from './roads'
import { findOf } from './roster'
import { DAY, DAY_NO, PHASE, DAY_START } from './daylight'

/** The left summit, where the flag goes, and the climbers' hut. */
export const SUMMIT = vec2(-3.31, 13.69)
export const HUT = vec2(-2, 12.4)

// A climb takes six days: four of climbing by daylight, camped at night, a day at the top with the flag, and a day down.
const CLIMB_DAY = DAY_NO - 6 * floor(DAY_NO / 6)
const WALK = smoothstep(0.28, 0.72, PHASE)
/** How far up the leader is, 0 at the hut and 1 at the summit. */
export const CLIMBED = CLIMB_DAY < 3.5 ? (CLIMB_DAY + WALK) / 4 : CLIMB_DAY < 4.5 ? 1 : 1 - WALK
/** 1 while the climbers walk, -1 on the way down, 0 in camp. */
export const CLIMBING = PHASE > 0.28 && PHASE < 0.72 ? (CLIMB_DAY > 4.5 ? -1 : CLIMB_DAY < 3.5 ? 1 : 0) : 0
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
  const low = vec2(-1.5, 13.38)
  const middle = vec2(-2.2, 13.5)
  const top = vec2(-2.78, 13.57)
  const a = vec2(s < 1 ? HUT : s < 2 ? low : s < 3 ? middle : top)
  const b = vec2(s < 1 ? low : s < 2 ? middle : s < 3 ? top : SUMMIT)

  return vec2(mix(a, b, s - min(floor(s), 3)))
}

/** Leave space at the hut and the five shrines, using the same plots as `cast`. */
export const clearing = (at: vec2) => {
  let gap = length(vec2(at - HUT))
  for (let k = 0; k < 5; k += 1) {
    const plot = findOf(k < 2 ? 71 + k : 75 + k)
    gap = min(gap, length(vec2(at - plot.xy * 10)) - 0.12)
  }

  return (1 - vec2(roads(at)).y) * smoothstep(0.16, 0.26, gap)
}
