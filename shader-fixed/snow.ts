// Snow in winter: soft flakes on some days, and a blizzard when a storm comes, with the
// flakes driven sideways and a white veil over the view.
import { clamp, floor, fract, length, max, mix, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, T, TWILIGHT } from './daylight'
import { fbm2, hash2, step01 } from './noise'
import { COLD } from './seasons'
import { SNOWFALL, STORM } from './weather'

/** Three layers of flakes, the far ones small and slow, over the whole picture. */
export const snowfall = (under: vec3, haze: vec3, X: number, Y: number) => {
  const blizzard = STORM * COLD
  const fall = max(SNOWFALL, STORM) * COLD
  let flakes = 0
  for (let k = 0; k < 3; k += 1) {
    const scale = 13 + 11 * k
    const across = T * (0.12 + 1.6 * blizzard) * (1 + 0.3 * k) + 0.25 * sin(Y * 4 + T * 0.3 + k * 2)
    const g = vec2(X * scale + across, Y * scale + T * (0.5 + 0.25 * k) * (1 + 0.8 * blizzard))
    const id = vec2(floor(g) + vec2(k * 19, k * 19))
    const jitter = vec2(hash2(id) - 0.5, hash2(vec2(id + vec2(7, 7))) - 0.5)
    const f = vec2(fract(g) - vec2(0.5, 0.5) - jitter * 0.6)
    const here = step01(hash2(vec2(id + vec2(3, 3))) - 0.8 + 0.6 * fall)
    flakes += here * smoothstep(0.1 - 0.02 * k, 0.02, length(f)) * (1 - 0.25 * k)
  }
  const gust = 0.75 + 0.25 * fbm2(vec2(X * 2 + T * 0.4, Y * 3))
  const veil = vec3(mix(under, haze * 1.05 + vec3(0.12, 0.12, 0.12), blizzard * 0.4 * gust))
  const white = vec3(vec3(0.9, 0.93, 1) * (DAYLIGHT + 0.6 * TWILIGHT + 0.3 * NIGHT))

  return vec3(mix(veil, white, clamp(flakes, 0, 1) * 0.85 * smoothstep(0, 0.05, fall)))
}
