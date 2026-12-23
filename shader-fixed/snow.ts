// Snow in winter: soft flakes on some days, and a blizzard when a storm comes, with the
// flakes driven sideways and a white veil over the view.
import { clamp, floor, fract, length, max, mix, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, T, TWILIGHT } from './daylight'
import { hash2, step01 } from '../shader/noise'
import { cloud2 } from './noisetex'
import { COLD } from './seasons'
import { SNOWFALL, STORM } from './weather'

/** Four layers of fine flakes, each its own size and flutter; the far ones are small, slow and faint. */
export const snowfall = (under: vec3, haze: vec3, X: number, Y: number) => {
  const blizzard = STORM * COLD
  const fall = max(SNOWFALL, STORM) * COLD
  let flakes = 0
  for (let k = 0; k < 4; k += 1) {
    const scale = 24 + 17 * k
    const speed = 1 - 0.17 * k
    const across = T * (0.1 + 1.6 * blizzard) * speed + 0.35 * sin(Y * 5 + T * 0.4 + k * 2)
    const g = vec2(X * scale + across, Y * scale + T * (0.9 + 0.8 * blizzard) * speed)
    const id = vec2(floor(g) + vec2(k * 19, k * 19))
    const big = hash2(vec2(id + vec2(11, 5)))
    const jitter = vec2(hash2(id) - 0.5, hash2(vec2(id + vec2(7, 7))) - 0.5)
    // Each flake wanders a little on its own way down.
    const flutter = vec2(sin(T * (0.7 + big) + big * 40), 0) * 0.08
    const f = vec2(fract(g) - vec2(0.5, 0.5) - jitter * 0.7 - flutter)
    const here = step01(hash2(vec2(id + vec2(3, 3))) - 0.75 + 0.55 * fall)
    flakes += here * smoothstep(0.035 + 0.06 * big * big, 0.01, length(f)) * (0.45 + 0.55 * big) * (1 - 0.18 * k)
  }
  const gust = 0.75 + 0.25 * cloud2(vec2(X * 2 + T * 0.4, Y * 3))
  const veil = vec3(mix(under, haze * 1.05 + vec3(0.12, 0.12, 0.12), blizzard * 0.4 * gust))
  const white = vec3(vec3(0.9, 0.93, 1) * (DAYLIGHT + 0.6 * TWILIGHT + 0.3 * NIGHT))

  return vec3(mix(veil, white, clamp(flakes, 0, 1) * 0.7 * smoothstep(0, 0.05, fall)))
}
