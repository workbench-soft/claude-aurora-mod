// Fog: it pools in the valleys on some days, thickest at dawn and dusk, and
// drifts with the wind in banks. The land, the pines and the far ranges all sink into it.
import { buffer, clamp, exp, max, mix, normalize, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { EYE, lens } from './flight'
import { land } from './land'
import { NIGHT, SUN_COLOR, T, TWILIGHT } from './daylight'
import { fbm2, noise1 } from './noise'
import { FOG } from './weather'

/** Today's fog, by the hour. */
const AMOUNT = FOG * (0.55 + 0.45 * TWILIGHT + 0.2 * NIGHT)

/** The fog's color: the horizon's haze, warmed by a low sun. */
export const fogTint = (haze: vec3) => vec3(haze * 1.1 + SUN_COLOR * TWILIGHT * 0.06 + vec3(0.012, 0.016, 0.03) * NIGHT)

/** Fog in x. The other lanes share the sky's haze between water, clouds and figures. */
export const banks: Buffer = buffer({ scale: 0.3, filter: 'linear' }, p => {
  const ray = lens(p.point)
  const haze = skyColor(vec3(normalize(ray)))
  const xz = vec2(EYE.xz + ray.xz * (land.sample(p.uv, 0).x / 1.5))
  // The wind carries the banks along, and a second, faster layer curls their edges.
  const wind = vec2(T * 0.022, T * 0.008)
  let curl = 0
  for (let k = 0; k < 2; k += 1) {
    curl = fbm2(vec2(k < 1 ? xz * 0.45 - wind * 1.7 : xz * 0.16 + wind + curl * 0.9))
  }

  return vec4(curl, haze)
})

/** A thin haze lies in the valleys on clear days too. */
const AIR = max(AMOUNT, 0.14 + 0.08 * TWILIGHT)

/** How much fog hides a point at height `y`, `far` away: it lies low, in the drifting banks. `bank` comes from `banks`. */
export const fogAt = (y: number, far: number, bank: number) => {
  const low = smoothstep(1.5, 0.4, y + 0.7 * (bank - 0.5))
  const thick = 0.25 + 0.75 * smoothstep(0.32, 0.68, bank)

  return clamp(AIR * 1.5 * low * thick * (1 - exp(-0.12 * far)) * smoothstep(45, 30, far), 0, 0.94)
}

/** A thin mist that always lies along the bottom of the view, over the near ground. Its thick and thin parts come
 * from `banks`, so they lie on the land and drift with the wind, not with the camera. */
export const groundMist = (under: vec3, tint: vec3, fogDensity: number, Y: number) => {
  if (Y > 0.2) {
    return under
  }
  const drift = smoothstep(0.25, 0.75, fogDensity)

  return vec3(mix(under, tint, 0.25 * smoothstep(0.2, 0, Y) * (0.55 + 0.45 * drift)))
}

/** A band of fog on the screen below `top`, lying at the foot of a far range. */
export const fogBand = (under: vec3, tint: vec3, X: number, Y: number, top: number, seed: number) => {
  const band = smoothstep(top, top - 0.06, Y) * (0.35 + 0.65 * noise1(X * 2 + seed * 7 + T * 0.008 * (1 + 0.3 * seed)))

  return vec3(mix(under, tint, clamp(AMOUNT * band, 0, 0.95)))
}
