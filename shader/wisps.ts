// Two rare lights near the ground. In a rainy storm a ball of lightning now and then floats low over the land,
// crackles and pops. On some quiet nights a pale wandering light drifts over the forest, dims and comes back.
import { dot, exp, floor, fract, PI, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { NIGHT, T } from './daylight'
import { hash1, noise1, step01 } from './noise'
import { land } from './land'
import { COLD } from './seasons'
import { STORM, WANDERERS } from './weather'

/** A soft ball of light at `at`, seen from (X, Y): a sharp core of radius `r` in a halo five times as wide. */
const orb = (X: number, Y: number, at: vec2, r: number) => {
  const d = vec2(vec2(X, Y) - at)
  const q = dot(d, d) / (r * r)

  return exp(-q) * 1.6 + 0.25 * exp(-q * 0.04)
}

const BALL_SLOT = floor(T / 24)
/** How far through its life the ball is: it lives the first 0.4 of its slot, about 10 seconds. */
const BALL_AGE = fract(T / 24) / 0.4
/** About one slot in four of a rainy storm brings a ball. It fades in, crackles, and ends in a flash. */
const BALL = step01(0.25 - hash1(BALL_SLOT * 5.3)) * smoothstep(0.5, 0.8, STORM) * (1 - COLD) * step01(1 - BALL_AGE)
  * smoothstep(0, 0.08, BALL_AGE) * (0.7 + 0.3 * noise1(T * 23)) * (1 + 3 * smoothstep(0.9, 1, BALL_AGE))

const WISP_SLOT = floor(T / 45)
const WISP_AGE = fract(T / 45)
/** About 3 slots in 5 of a wandering night bring a light. It fades in and out over the slot and breathes. */
const WISP = step01(0.6 - hash1(WISP_SLOT * 7.7)) * WANDERERS * NIGHT * (1 - STORM) * smoothstep(0, 0.15, WISP_AGE) * smoothstep(1, 0.8, WISP_AGE)
  * smoothstep(-0.7, 0.4, sin(T * 0.45 + hash1(WISP_SLOT * 2.3) * 2 * PI))

/** The two lights at a screen point, in screen heights, `W` the screen's width. They hang about 4 units ahead, so a slope or a tree nearer hides them. */
export const wisps = (uv: vec2, X: number, Y: number, W: number) => {
  let col = vec3(0)
  if (BALL + WISP <= 0) {
    return col
  }
  if (BALL > 0) {
    const seed = vec3(hash1(BALL_SLOT * vec3(2.7, 4.1, 3.9)))
    const drift = vec2(noise1(vec2(T * 1.7, T * 1.3 + 9)))
    const x = W * (0.2 + 0.6 * seed.x) + (seed.y - 0.5) * 0.24 * BALL_AGE + 0.01 * (drift.x - 0.5)
    const y = 0.12 + 0.12 * seed.z + 0.012 * sin(T * 2.3) + 0.015 * (drift.y - 0.5)
    col = vec3(col + vec3(1, 0.78, 0.5) * BALL * orb(X, Y, vec2(x, y), 0.005))
  }
  if (WISP > 0) {
    const x = W * (0.25 + 0.5 * hash1(WISP_SLOT * 1.9)) + (hash1(WISP_SLOT * 6.1) - 0.5) * 0.5 * WISP_AGE + 0.04 * sin(T * 0.13)
    const y = 0.08 + 0.14 * hash1(WISP_SLOT * 8.3) + 0.01 * sin(T * 0.31)
    col = vec3(col + vec3(0.5, 0.9, 1) * WISP * orb(X, Y, vec2(x, y), 0.0045))
  }

  return vec3(col * smoothstep(5, 6.5, land.sample(uv, 0).x))
}
