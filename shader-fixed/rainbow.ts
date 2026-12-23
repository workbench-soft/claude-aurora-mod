// A rainbow on a rainy day while the sun is up: a bright bow, red outside, and a faint second
// bow with its colors turned round. It hangs in a fixed direction of the world, so it holds
// its place as the camera turns.
import { abs, clamp, dot, fract, mix, normalize, sin, smoothstep, sqrt, vec3 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'
import { step01 } from '../shader/noise'
import { COLD } from './seasons'
import { STORM } from './weather'

/** One lane of a hue: 0 red, a third green, two thirds blue. */
const lane = (hue: number) => clamp(abs(fract(hue) * 6 - 3) - 1, 0, 1)

/** The colors across one bow: `t` runs 0 at the red edge to 1 at the violet edge. */
const bow = (t: number) => {
  const inside = step01(t) * step01(1 - t)
  const at = clamp(t, 0, 1)
  const hue = at * sqrt(at) * 0.8

  return vec3(vec3(lane(hue), lane(hue + 0.6667), lane(hue + 0.3333)) * sqrt(sin(3.14159 * at)) * inside)
}

/** The rainbow over the sky behind the land. */
export const rainbow = (under: vec3, rd: vec3) => {
  const show = STORM * (1 - COLD) * smoothstep(0.08, 0.3, ELEV)
  const mu = dot(rd, normalize(vec3(SUN.x > 0 ? -0.14 : 0.14, -0.21, 0.97)))
  const fade = show * mix(1, 0.55, smoothstep(0.1, 0.4, rd.y))
  const bows = vec3(bow((mu - 0.845) / 0.042) * 0.3 + bow(1 - (mu - 0.755) / 0.044) * 0.1)

  return vec3(under + bows * fade + vec3(0.05, 0.055, 0.06) * show * smoothstep(0.887, 0.9, mu))
}
