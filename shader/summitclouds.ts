// Summit clouds: heaps of cumulus that sail across at summit height on the wind, pile up
// where a peak holds them and hide its tip, then thin and move on. Lit by the sun, shaded inside.
import { abs, dot, exp, max, min, mix, normalize, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, SUN, T } from './daylight'
import { LIGHT } from './highclouds'
import { fbm2, noise1, noise2 } from './noise'
import { SUMMIT_LEFT, SUMMIT_RIGHT } from './flight'
import { CAPS } from './weather'

/** Billows: one smooth octave, then four creased ones, for the cauliflower look of a cloud top. */
const billows = (start: vec2) => {
  let v = vec2(start)
  let sum = 0
  let gain = 0.5
  for (let i = 0; i < 5; i += 1) {
    const n = noise2(v)
    sum += gain * (i < 1 ? n : abs(2 * n - 1))
    v = vec2(v.x * 2.03 + 1.7, v.y * 2.03 - 0.9)
    gain *= 0.5
  }

  return sum
}

/** How much a summit holds the cloud: a ragged patch over its tip, drawn out a little downwind. */
const held = (x: number, Y: number, summit: vec2) => {
  const ragged = (fbm2(vec2(x * 4 - T * 0.008, Y * 4)) - 0.5) * 0.7
  const d = vec2((x - summit.x - 0.04) / 0.3 + ragged, (Y - summit.y + 0.03) / 0.11 + ragged)

  return smoothstep(1, 0, dot(d, d))
}

/** The cloud's thickness at a point: above zero inside it. The base is flat, the top heaped. */
const thickness = (x: number, Y: number, hold: number) => {
  const wx = x - T * 0.003
  const big = fbm2(vec2(wx * 1.5, Y * 3.5 + T * 0.001))
  const fine = billows(vec2(wx * 5 + big * 1.5, Y * 8 + T * 0.002))
  const h = Y - 0.475 - 0.035 * noise1(wx * 2.5 + 3)

  return (big * 0.6 + fine * 0.4) * (1 + 0.5 * hold) + 0.14 * hold - 0.56 - 2.5 * max(h, 0) - 2.6 * max(-h, 0)
}

/** The summit clouds over the land. `x` is measured from the middle of the screen. */
export const summitClouds = (under: vec4, haze: vec3, x: number, Y: number) => {
  if (Y < 0.3 || Y > 0.9 || min(abs(Y - SUMMIT_LEFT.y), abs(Y - SUMMIT_RIGHT.y)) > 0.24) {
    return under
  }
  const hold = max(held(x, Y, SUMMIT_LEFT), held(x, Y, SUMMIT_RIGHT))
  const d = thickness(x, Y, hold)
  if (d < -0.08) {
    return under
  }
  const sunward = vec2(normalize(vec2(SUN.x, max(ELEV, 0) + 0.3)))
  const lit = exp(-4 * max(thickness(x + sunward.x * 0.03, Y + sunward.y * 0.03, hold), 0))
  const body = vec3(mix(mix(haze * 0.8, LIGHT * 0.6, 0.5), LIGHT * 1.15, lit))

  return vec4(mix(under, vec4(body, 1), max(smoothstep(0, 0.08, d), 0.3 * smoothstep(-0.08, 0, d)) * 0.95 * CAPS))
}
