// Snow in winter: soft flakes on some days, and a blizzard when a storm comes, with the
// flakes driven sideways and a white veil over the view.
import { clamp, floor, fract, length, max, mix, sin, size, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, T, TWILIGHT } from './daylight'
import { EYE, PAN } from './flight'
import { fbm2, hash2, step01 } from './noise'
import { COLD } from './seasons'
import { FLOWN } from './storm'
import { CELLS } from './travel'
import { SNOWFALL, STORM } from './weather'

/** Four layers of fine flakes, each its own size and flutter; the far ones are small, slow and faint. */
// The flakes hang in the air. A layer's cells a screen height are its depth, so one shift in cells moves near flakes further than far ones.
export const snowfall = (under: vec3, haze: vec3, X: number, Y: number) => {
  const blizzard = STORM * COLD
  const fall = max(SNOWFALL, STORM) * COLD
  // From the point the camera flies toward, turned with its heading as the stars are.
  const x = X - (0.5 * size.x) / size.y + PAN
  const y = Y - 0.29
  let flakes = 0
  for (let k = 0; k < 4; k += 1) {
    // Flying forward brings a layer nearer. At the camera it fades out and starts again at the far end.
    const depth = fract((k + 0.5 - FLOWN.y) / 4) * 4
    const scale = 15.5 + 17 * depth
    const speed = 1 - 0.17 * k
    const across = T * (0.1 + 1.6 * blizzard) * speed + 0.35 * sin(Y * 5 + T * 0.4 + k * 2)
    const g = vec2(x * scale + across + FLOWN.x, y * scale + T * (0.9 + 0.8 * blizzard) * speed + EYE.y * CELLS)
    const id = vec2(floor(g) + vec2(k * 19, k * 19))
    // One hash gives all of a flake's chances: its later digits are as random as its first.
    const luck = hash2(id)
    const big = fract(luck * 57)
    const jitter = vec2(luck - 0.5, fract(luck * 91) - 0.5)
    // Each flake wanders a little on its own way down.
    const flutter = vec2(sin(T * (0.7 + big) + big * 40), 0) * 0.08
    const f = vec2(fract(g) - vec2(0.5, 0.5) - jitter * 0.7 - flutter)
    const here = step01(fract(luck * 370) - 0.75 + 0.55 * fall)
    const shows = (1.09 - 0.18 * depth) * smoothstep(0, 0.5, depth) * smoothstep(4, 3.5, depth)
    flakes += here * smoothstep(0.035 + 0.06 * big * big, 0.01, length(f)) * (0.45 + 0.55 * big) * shows
  }
  const gust = 0.75 + 0.25 * fbm2(vec2((X + PAN) * 2 + T * 0.4, Y * 3))
  const veil = vec3(mix(under, haze * 1.05 + vec3(0.12, 0.12, 0.12), blizzard * 0.4 * gust))
  const white = vec3(vec3(0.9, 0.93, 1) * (DAYLIGHT + 0.6 * TWILIGHT + 0.3 * NIGHT))

  return vec3(mix(veil, white, clamp(flakes, 0, 1) * 0.7 * smoothstep(0, 0.05, fall)))
}
