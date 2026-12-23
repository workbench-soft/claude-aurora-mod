// A storm day: a dark deck of mammatus, the pouches that hang under a storm cloud,
// then fine rain over the whole view and a lightning bolt every few seconds. Winter storms snow: see `snow`.
import { abs, dot, exp, floor, fract, max, mix, normalize, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { clouds } from './clouds'
import { DAYLIGHT, SUN, T } from './daylight'
import { TILTING } from './drift'
import { cirrus, LIGHT } from './highclouds'
import { hash1, hash2, noise1, noise2, step01 } from '../shader/noise'
import { cloud2 } from './noisetex'
import { COLD } from './seasons'
import { STORM } from './weather'

/** The storm deck over the sky: dark, with rows of soft pouches the low sun lights from the side. */
export const stormDeck = (rd: vec3, under: vec3, haze: vec3) => {
  if (rd.y < 0) {
    return under
  }
  const at = vec2((rd.xz / (rd.y + 0.12)) * 1.3 + vec2(T * 0.006, 0))
  const deck = smoothstep(0.3, 0.55, cloud2(vec2(at * 0.5 + vec2(7, 7))) + 0.4 * STORM) * smoothstep(0.02, 0.2, rd.y)
  const warped = vec2(at + vec2(cloud2(vec2(at * 1.3)) - 0.5, cloud2(vec2(at * 1.3 + vec2(5, 5))) - 0.5) * 0.5)
  const sunward = vec2(normalize(vec2(SUN.x + 0.001, SUN.z + 0.001)))
  let pouch = 0
  let side = 0
  for (let k = 0; k < 3; k += 1) {
    const cell = vec2(warped * (2.2 + 1.7 * k) + vec2(k * 7.3, k * 7.3))
    const id = vec2(floor(cell))
    const jitter = vec2(hash2(id) - 0.5, hash2(vec2(id + vec2(31, 31))) - 0.5)
    const f = vec2(fract(cell) - vec2(0.5, 0.5) - jitter * 0.3)
    const r = 0.22 + 0.12 * hash2(vec2(id + vec2(9, 9)))
    const dome = smoothstep(0, 1, max(1 - dot(f, f) / (r * r), 0))
    if (dome > pouch) {
      pouch = dome
      side = dot(f, sunward) / r
    }
  }
  const dark = vec3(haze * 0.3 + LIGHT * 0.07 + vec3(0.02, 0.022, 0.03) * DAYLIGHT)
  const glow = vec3(LIGHT * 0.42 * pouch * (0.55 + 0.45 * side) * smoothstep(0.3, 0.6, deck))

  return vec3(mix(under, dark * (1 + 0.5 * cloud2(vec2(at * 2))) + glow, deck * STORM * 0.96))
}

const STRIKE = floor(T / 3.5)
const SINCE = fract(T / 3.5)
/** How bright this frame's lightning is: a bolt strikes on about half of each 3.5 second slot and flickers out. */
const FLASH = step01(hash1(STRIKE * 7.3) - 0.55) * STORM * (1 - COLD) * exp(-SINCE * 9) * (0.55 + 0.45 * sin(SINCE * 70))

/** The bolt and its glow, far behind the land, at the sky's point (`farPoint`): it slides with the sky as the camera turns, and the ranges are drawn over it. */
export const lightning = (under: vec3, X: number, Y: number, W: number) => {
  const at = W * (0.15 + 0.7 * hash1(STRIKE * 3.1))
  const lean = (Y - 0.9) * 0.2 * (hash1(STRIKE + 0.5) - 0.5)
  const off = abs(X - at - 0.06 * (noise1(Y * 14 + STRIKE) - 0.5) - 0.02 * (noise1(Y * 55 + STRIKE * 2) - 0.5) - lean)
  const bolt = (smoothstep(0.005, 0, off) + 0.2 * exp(-off * 50)) * smoothstep(0.44, 0.52, Y)

  return vec3(under + vec3(0.75, 0.8, 1) * FLASH * (bolt * 3 + 0.3 * exp(-abs(X - at) * 2.5)))
}

/** Fine slanted rain over the whole view, lit by the flash. */
export const rainfall = (under: vec3, haze: vec3, X: number, Y: number) => {
  const wet0 = STORM * (1 - COLD)
  const slant = X + Y * 0.18
  const rain = noise2(vec2(slant * 330, Y * 7 + T * 6)) * (0.5 + 0.5 * noise2(vec2(slant * 9 + T * 0.2, Y * 2 + T * 1.5)))
  const wet = vec3(mix(under, haze * 0.9 + vec3(0.04, 0.04, 0.04), wet0 * (0.16 + 0.22 * smoothstep(0.45, 0.85, rain))))

  return vec3(wet + vec3(0.75, 0.8, 1) * FLASH * 0.15)
}

/** Every cloud of the sky over `clear`. `H` is the height on the screen: the land hides the sky under 0.265 of it, and in the opening tilt the clouds fade out toward that line. */
export const overcast = (rd: vec3, clear: vec3, haze: vec3, H: number) => {
  if (H < 0.265) {
    return clear
  }

  return vec3(mix(clear, vec3(stormDeck(rd, vec3(clouds(rd, cirrus(rd, clear))), haze)), mix(1, smoothstep(0.265, 0.45, H), TILTING)))
}
