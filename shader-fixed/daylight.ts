// The clock: a day every 5 minutes, the sun's path through it, and the moon by night.
import { clamp, cos, exp, floor, fract, mix, normalize, PI, pow, sin, smoothstep, still, time, values, vec3 } from 'claude-code/shader'

/** Seconds; with reduced motion the clock stops at night, under the aurora. */
export const T = time * (1 - still) + 40 * still
export const DAY = 300
/** Where in the day time 0 falls: 0.80 is the end of dusk, so the aurora has about 2 minutes before dawn. */
export const { isReturning, zoom, isDay } = values({ isReturning: [0, 1], zoom: [-1, 1], isDay: [0, 1] })
/** With `/day` on it is 0.35, mid-morning. */
export const DAY_START = 0.8 - 0.45 * isDay
/** The day's number, and how far through it we are: 0 is midnight, 0.25 sunrise, 0.75 sunset. */
export const DAY_NO = floor(T / DAY + DAY_START)
export const PHASE = fract(T / DAY + DAY_START)

const A = 2 * PI * (PHASE - 0.25)
/** It rises over the range on the right, swings round to light the faces at noon, and sets on the left. */
export const sunAt = (a: number) => vec3(normalize(vec3(cos(a) * mix(0.3, 0.75, clamp(sin(a) * 2, 0, 1)), sin(a) * 0.62, mix(0.8, -0.05, clamp(sin(a), 0, 1)))))
export const SUN = sunAt(A)
/** How far the sun is along its arc: 0 at sunrise, 1 at sunset. */
export const ARC = clamp(2 * PHASE - 0.5, 0, 1)
export const MOON = vec3(normalize(vec3(-0.8, 0.35, 0.45)))
/** Where the moon's disc hangs in the sky, opposite the sun. */
export const MOON_SKY = vec3(normalize(vec3(-cos(A) * 0.35, 0.12 - sin(A) * 0.5, 0.8)))

export const ELEV = SUN.y
export const NIGHT = smoothstep(0.02, -0.16, ELEV)
export const DAYLIGHT = smoothstep(0.02, 0.3, ELEV)
export const TWILIGHT = exp(-pow((ELEV + 0.02) / 0.14, 2))
/** Red at the horizon, white by midday. */
export const SUN_COLOR = vec3(mix(vec3(1, 0.38, 0.1), vec3(1, 0.94, 0.84), smoothstep(0, 0.28, ELEV)))
