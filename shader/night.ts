// The night sky's small lights: twinkling stars, and meteors, more of them on a shower night.
import { clamp, dot, exp, floor, fract, min, normalize, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { T } from './daylight'
import { hash1, hash2, step01 } from './noise'
import { SHOWER } from './weather'

/** Stars, a few in each cell of a fine grid, each twinkling at its own pace. */
export const stars = (X: number, Y: number) => {
  const cell = vec2(floor(vec2(X * 90, Y * 90)))
  const h = hash2(cell)
  const spot = vec2(fract(vec2(X * 90, Y * 90)) - 0.5 - (vec2(hash2(vec2(cell + 3.1)), hash2(vec2(cell + 7.7))) - 0.5) * 0.6)
  const star = step01(h - 0.93) * exp(-dot(spot, spot) * 90) * (0.55 + 0.45 * sin(T * (1 + h * 3) + h * 50))

  return star * smoothstep(0.32, 0.5, Y)
}

/** A soft line from a meteor's head back along its tail. */
const meteor = (P: vec2, k: number, W: number) => {
  const period = 6 + k * 2.7
  const t = (T + k * 3.1) % period
  const n = floor((T + k * 3.1) / period)
  const start = vec2(W * (0.3 + 0.7 * hash1(n * 7.3 + k)), 0.6 + 0.35 * hash1(n * 3.1 + k * 5))
  const dir = vec2(normalize(vec2(-1, -0.35 - 0.3 * hash1(n + k * 9))))
  const head = vec2(start + dir * t * 0.75)
  const along = clamp(dot(vec2(head - P), dir), 0, 0.16)
  const gap = vec2(P - (head - dir * along))
  const line = exp(-dot(gap, gap) / 0.0000035) * (1 - along / 0.16)
  const life = smoothstep(0, 0.08, t) * smoothstep(0.75, 0.45, t)

  return line * life
}

/** Tonight's meteors: one to five at a time. */
export const meteors = (X: number, Y: number, W: number) => {
  let fall = 0
  for (let k = 0; k < 5; k += 1) {
    fall += meteor(vec2(X, Y), k, W) * clamp(SHOWER - k, 0, 1)
  }

  return vec3(vec3(0.9, 0.95, 1) * min(fall, 1))
}
