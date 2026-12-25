// Fireflies: on some warm evenings small lights drift and blink over the forest,
// from sunset into the first hours of the night.
import { clamp, cos, dot, exp, floor, max, PI, pow, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { PHASE, T } from './daylight'
import { AHEAD, EYE, lens, RIGHT } from './flight'
import { land } from './land'
import { hash2, step01 } from './noise'
import { GREEN } from './seasons'
import { FIREFLIES } from './weather'

/** How many are out now: none by day, in winter, or late at night. */
const OUT = FIREFLIES * GREEN * smoothstep(0.74, 0.79, PHASE) * smoothstep(1, 0.9, PHASE)

/** The light of the fireflies at a pixel. Each lives in a cell of a grid on the ground, two grids of two sizes, and
 * wanders and blinks in it. Where it is comes from the world, so it stays put as the camera flies. Far ones fade. */
export const fireflies = (uv: vec2, point: vec2) => {
  const depth = land.sample(uv, 0).x
  if (OUT <= 0 || depth > 9) {
    return vec3(0)
  }
  const ray = vec3(lens(point))
  const hit = vec3(EYE + ray * (depth / 1.5))
  let glow = 0
  for (let k = 0; k < 2; k += 1) {
    const cell = 0.5 - 0.2 * k
    const grid = vec2(hit.xz / cell + k * 3.7)
    const seed = hash2(vec2(floor(grid) + vec2(k * 17, 0)))
    const turn = seed * 2 * PI
    const centre = vec2(0.5 + 0.3 * sin(T * (0.3 + 0.4 * seed) + turn), 0.5 + 0.3 * cos(T * (0.23 + 0.3 * seed) + turn * 1.7))
    const at = vec2((floor(grid) + centre - k * 3.7) * cell)
    const rel = vec3(vec3(at.x, hit.y, at.y) - EYE)
    const ahead = max(dot(rel, AHEAD), 0.3)
    // The gap on the screen to the firefly, in the size its grid had on the screen before, a little bigger near.
    const d = vec2((vec2(dot(rel, RIGHT), rel.y) * 1.5) / ahead - vec2(dot(ray, RIGHT), ray.y)) * (9 + 7 * k) * clamp(ahead / 3, 0.6, 1.5)
    const blink = pow(max(sin(T * (1.2 + 2 * seed) + turn * 3), 0), 3)
    glow += step01(seed - 0.45) * blink * (exp(-dot(d, d) * 900) + 0.25 * exp(-dot(d, d) * 120))
  }

  return vec3(vec3(0.85, 1, 0.35) * glow * OUT * smoothstep(9, 5, depth))
}
