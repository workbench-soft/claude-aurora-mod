// The far ranges: seven ridgelines behind the land, each one paler than the one
// in front of it, with mist at its foot. Drawn on the screen, so they cost little.
import { abs, clamp, mix, pow, smoothstep, size, vec3 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, TWILIGHT } from './daylight'
import { fogBand } from './fog'
import { noise1 } from '../shader/noise'

/** A ridgeline along x: sharp crests, each octave strongest where the last one peaked. */
const ridgeline = (at: number) => {
  let x = at
  let sum = 0
  let gain = 0.6
  let weight = 1
  for (let i = 0; i < 5; i += 1) {
    const crest = 1 - abs(noise1(x) * 2 - 1)
    sum += gain * crest * crest * weight
    weight = clamp(crest * crest * 1.6, 0, 1)
    gain *= 0.45
    x = x * 2.03 + 1.7
  }

  return sum
}

/** Paints the ranges over the sky, far to near. `haze` is the horizon's color, `tint` the fog's. */
export const farRanges = (under: vec3, haze: vec3, tint: vec3, X: number, Y: number) => {
  let col = vec3(under)
  const blue = vec3(vec3(0.035, 0.07, 0.13) * (DAYLIGHT + 0.8 * TWILIGHT) + vec3(0.006, 0.01, 0.02) * NIGHT)
  const deep = vec3(mix(vec3(haze * 0.3), blue, 0.65))
  const edge = 1.2 / size.y
  for (let k = 0; k < 7; k += 1) {
    const near = k / 6
    const crest = 0.455 - 0.06 * smoothstep(0.75, 0.1, X) - 0.018 * k + (0.11 - 0.006 * k) * (ridgeline(X * (1.7 + 0.3 * k) + k * 11.3) - 0.3)
    col = vec3(fogBand(col, tint, X, Y, crest - 0.004, k))
    // The farthest range is barely darker than the sky.
    let range = vec3(mix(haze, deep, 0.04 + 0.48 * pow(near, 1.6)))
    // Mist at the foot of each range: paler toward its base.
    range = vec3(mix(range, vec3(haze * 1.03), 0.85 * smoothstep(0, 0.16, crest - Y) * (1 - 0.45 * near)))
    col = vec3(mix(col, range, smoothstep(edge, -edge, Y - crest)))
  }

  return col
}
