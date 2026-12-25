// Seasons: a new one every 5 days, winter, spring, summer, autumn, blending over the fifth day.
import { floor, fract, mix, smoothstep, step, vec4 } from 'claude-code/shader'
import { DAY, T } from './daylight'

/** x snowline height, y aurora strength, z autumn color, w green in the meadows. */
const WINTER = vec4(0.7, 1, 0, 0)
const SPRING = vec4(1.55, 0.6, 0, 0.65)
const SUMMER = vec4(2.6, 0.3, 0, 1)
const AUTUMN = vec4(1.95, 0.8, 1, 0.35)
const pick = (k: number) => {
  const w = k - 4 * floor(k / 4)

  return vec4(mix(mix(mix(WINTER, SPRING, step(0.5, w)), SUMMER, step(1.5, w)), AUTUMN, step(2.5, w)))
}

// A session starts in summer, with green meadows and bare rock under the snowline: winter comes 10 days in.
const AT = T / (DAY * 5) + 2
const SEASON = vec4(mix(pick(floor(AT)), pick(floor(AT) + 1), smoothstep(0.8, 1, fract(AT))))
export const SNOWLINE = SEASON.x
export const AURORA_SEASON = SEASON.y
export const AUTUMN_GOLD = SEASON.z
export const GREEN = SEASON.w
/** How wintry it is: 1 in winter, 0 once the snowline has climbed. */
export const COLD = smoothstep(1.4, 0.8, SNOWLINE)
