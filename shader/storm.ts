// A storm day: a dark deck of mammatus, the pouches that hang under a storm cloud,
// then fine rain over the whole view and a lightning bolt every few seconds. Winter storms snow: see `snow`.
import { abs, dot, exp, floor, fract, max, mix, normalize, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { DAYLIGHT, SUN, T } from './daylight'
import { EYE, heading, PAN } from './flight'
import { LIGHT } from './highclouds'
import { fbm2, hash1, hash2, noise1, noise2, step01 } from './noise'
import { COLD } from './seasons'
import { STRIKE } from './travel'
import { STORM } from './weather'

/** How far the camera has flown (`travel`): x in snow cells to its right as the snow takes them, y in snow layers forward, z the cells alone. */
export const FLOWN = vec3(vec4(heading.at(vec2(2, 0))).xyz)

/** The storm deck over the sky: dark, with rows of soft pouches the low sun lights from the side. */
export const stormDeck = (rd: vec3, under: vec4, haze: vec3) => {
  if (rd.y < 0) {
    return under
  }
  const at = vec2((rd.xz / (rd.y + 0.12)) * 1.3 + vec2(T * 0.006, 0))
  // The cloud cover, two bends and the shade share one noise loop.
  let field = vec4(0)
  for (let k = 0; k < 4; k += 1) {
    const p = vec2(k < 1 ? at * 0.5 + 7 : k < 2 ? at * 1.3 : k < 3 ? at * 1.3 + 5 : at * 2)
    field = vec4(field.yzw, fbm2(p))
  }
  const deck = smoothstep(0.3, 0.55, field.x + 0.4 * STORM) * smoothstep(0.02, 0.2, rd.y)
  const warped = vec2(at + (field.yz - 0.5) * 0.5)
  const sunward = vec2(normalize(vec2(SUN.x + 0.001, SUN.z + 0.001)))
  let pouch = 0
  let side = 0
  for (let k = 0; k < 3; k += 1) {
    const cell = vec2(warped * (2.2 + 1.7 * k) + vec2(k * 7.3, k * 7.3))
    const id = vec2(floor(cell))
    const luck = hash2(id)
    const jitter = vec2(luck - 0.5, fract(luck * 91) - 0.5)
    const f = vec2(fract(cell) - vec2(0.5, 0.5) - jitter * 0.3)
    const r = 0.22 + 0.12 * fract(luck * 57)
    const dome = smoothstep(0, 1, max(1 - dot(f, f) / (r * r), 0))
    if (dome > pouch) {
      pouch = dome
      side = dot(f, sunward) / r
    }
  }
  const dark = vec3(haze * 0.3 + LIGHT * 0.07 + vec3(0.02, 0.022, 0.03) * DAYLIGHT)
  const glow = vec3(LIGHT * 0.42 * pouch * (0.55 + 0.45 * side) * smoothstep(0.3, 0.6, deck))

  return vec4(mix(under, vec4(dark * (1 + 0.5 * field.w) + glow, 1), deck * STORM * 0.96))
}

const SINCE = fract(T / 3.5)
/** How bright this frame's lightning is: a bolt strikes on about half of each 3.5 second slot and flickers out. */
export const FLASH = step01(hash1(STRIKE * 7.3) - 0.55) * STORM * (1 - COLD) * exp(-SINCE * 9) * (0.55 + 0.45 * sin(SINCE * 70))
/** The sky's slide when this bolt struck (`struck`). */
const STRUCK_AT = vec4(heading.at(vec2(4, 0))).y

/** The bolt and its glow, far behind the land. `X` is the sky's own across, `X + PAN`, so a turn left slides the bolt right as it does the stars. */
// It strikes where the view was when its slot began, so it keeps that place in the sky. The ranges and the land are drawn over it.
export const lightning = (under: vec3, X: number, Y: number, W: number) => {
  const at = STRUCK_AT + W * (0.15 + 0.7 * hash1(STRIKE * 3.1))
  const lean = (Y - 0.9) * 0.2 * (hash1(STRIKE + 0.5) - 0.5)
  const forks = vec2(noise1(vec2(Y * 14 + STRIKE, Y * 55 + STRIKE * 2)))
  const off = abs(X - at - 0.06 * (forks.x - 0.5) - 0.02 * (forks.y - 0.5) - lean)
  const bolt = (smoothstep(0.004, 0, off) + 0.2 * exp(-off * 50)) * smoothstep(0.44, 0.52, Y)

  return vec3(under + vec3(0.75, 0.8, 1) * FLASH * (bolt * 3 + 0.3 * exp(-abs(X - at) * 2.5)))
}

/** Fine slanted rain over the whole view, lit by the flash. */
// The rain hangs in the air 6 units away: it slides with the camera's heading, and against its way sideways and up.
export const rainfall = (under: vec3, haze: vec3, X: number, Y: number) => {
  const wet0 = STORM * (1 - COLD)
  const slant = X + PAN + FLOWN.z / 36 + Y * 0.18
  const up = Y + EYE.y * 0.25
  let rain = 1
  for (let k = 0; k < 2; k += 1) {
    const n = noise2(k < 1 ? vec2(slant * 330, up * 7 + T * 6) : vec2(slant * 9 + T * 0.2, up * 2 + T * 1.5))
    rain *= k < 1 ? n : 0.5 + 0.5 * n
  }
  const wet = vec3(mix(under, haze * 0.9 + vec3(0.04, 0.04, 0.04), wet0 * (0.16 + 0.22 * smoothstep(0.45, 0.85, rain))))

  return vec3(wet + vec3(0.75, 0.8, 1) * FLASH * 0.15)
}
