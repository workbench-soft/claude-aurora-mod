// Fireflies: on some warm evenings small lights drift and blink over the forest,
// from sunset into the first hours of the night.
import { cos, dot, exp, floor, fract, max, pow, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { PHASE, T } from './daylight'
import { hash2, step01 } from './noise'
import { GREEN } from './seasons'
import { FIREFLIES } from './weather'

/** How many are out now: none by day, in winter, or late at night. */
const OUT = FIREFLIES * GREEN * smoothstep(0.74, 0.79, PHASE) * smoothstep(1, 0.9, PHASE)

/** The light of the fireflies at a screen point: two layers, each wandering and blinking on its own. */
export const fireflies = (X: number, Y: number) => {
  if (Y > 0.36) {
    return vec3(0)
  }
  let glow = 0
  for (let k = 0; k < 2; k += 1) {
    const grid = vec2(X * (9 + 7 * k) + k * 3.7, Y * (9 + 7 * k))
    const seed = hash2(vec2(floor(grid) + vec2(k * 17, 0)))
    const turn = seed * 6.2832
    const centre = vec2(0.5 + 0.3 * sin(T * (0.3 + 0.4 * seed) + turn), 0.5 + 0.3 * cos(T * (0.23 + 0.3 * seed) + turn * 1.7))
    const d = vec2(fract(grid) - centre)
    const blink = pow(max(sin(T * (1.2 + 2 * seed) + turn * 3), 0), 3)
    glow += step01(seed - 0.45) * blink * (exp(-dot(d, d) * 900) + 0.25 * exp(-dot(d, d) * 120))
  }

  return vec3(vec3(0.85, 1, 0.35) * glow * OUT * smoothstep(0.36, 0.2, Y))
}
