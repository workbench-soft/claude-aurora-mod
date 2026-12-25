// Each day draws its own weather, so no two days and nights look alike. Every
// value is random per day and blends into the next day's before dawn.
import { abs, fract, max, min, sin, mix, smoothstep } from 'claude-code/shader'
import { DAY_NO, PHASE } from './daylight'
import { hash1, step01 } from '../shader/noise'

/** A random value for today, sliding into tomorrow's between 3 and 6 in the morning. */
const daily = (seed: number) => {
  const blend = smoothstep(0.12, 0.24, PHASE)
  const yesterday = hash1(DAY_NO * 13.7 + seed - 13.7)

  return mix(yesterday, hash1(DAY_NO * 13.7 + seed), blend)
}

/** The sky opens: all day on some days, and for a spell or two on the others. Storms keep it shut. */
const spell = smoothstep(0.3, 0.7, sin(PHASE * 12.566 + daily(33.3) * 6.2832))
const OPEN = max(smoothstep(0.6, 0.78, daily(31.1)), spell) * (1 - smoothstep(0.72, 0.9, daily(23.1)))
/** How much of the sky the clouds cover: clear, broken or heavy. */
export const CLOUDS = (0.35 + 0.5 * daily(1.3)) * (1 - OPEN)
/** How fiery the sunrise and sunset burn. */
export const FIRE = 0.5 + 0.8 * daily(2.9)
/** Fog in the valleys: none on most days, thick on some. */
export const FOG = smoothstep(0.45, 0.85, daily(4.1))
/** The aurora's strength tonight, from none to a storm, and its colors, green to purple and red. */
export const AURORA_POWER = 0.35 + 0.65 * smoothstep(0.1, 0.7, daily(5.7))
export const AURORA_HUE = daily(7.3)
/** How many meteors fall tonight. */
export const SHOWER = 1 + 4 * smoothstep(0.6, 1, daily(9.1))
/** The moon's phase, waxing and waning over 8 days: 0 new, 1 full. */
export const MOON_FULL = 1 - abs(2 * fract(DAY_NO / 8) - 1)
/** Which side the sun lights it from: 1 the right while it waxes, -1 the left while it wanes. */
export const MOON_SIDE = 1 - 2 * step01(fract(DAY_NO / 8) - 0.5)
/** A lunar eclipse on about half the full-moon nights: 0 none, 1 the whole moon in shadow at midnight. */
export const ECLIPSE = step01(daily(17.9) - 0.5) * smoothstep(0.8, 0.95, MOON_FULL) * smoothstep(0.1, 0.03, min(PHASE, 1 - PHASE))
/** Where the wind blows the clouds today. */
export const WIND = daily(11.9) * 6.2832
/** Fireflies come out on some evenings. */
export const FIREFLIES = smoothstep(0.45, 0.8, daily(15.3))
/** A pale wandering light drifts over the forest on about one night in four. */
export const WANDERERS = smoothstep(0.7, 0.85, daily(29.9))
/** High cirrus streaks, and the cumulus that drifts over the summits on some days. */
export const CIRRUS = smoothstep(0.3, 0.9, daily(21.7)) * (1 - OPEN)
export const CAPS = smoothstep(0.5, 0.8, daily(19.3)) * (1 - OPEN)
/** Stacked lens clouds on the summits, like a pagoda's roofs, on some days. */
export const LENS = smoothstep(0.6, 0.85, daily(25.7)) * (1 - OPEN)
/** A storm on about one day in five: a deck of mammatus, rain and lightning. */
export const STORM = smoothstep(0.72, 0.9, daily(23.1))
/** Snow falls on some winter days. */
export const SNOWFALL = smoothstep(0.4, 0.7, daily(27.3))
/** Waterfalls run down the summits on a storm day and through the day after it. */
export const FALLS = max(STORM, 0.75 * smoothstep(0.72, 0.9, daily(23.1 - 13.7)))
/** God rays fan out from the sun on about one day in three, fainter when the sky is clear or a storm shuts it. */
export const RAYS = smoothstep(0.55, 0.75, daily(37.7)) * (1 - 0.5 * OPEN) * (1 - 0.6 * STORM)
