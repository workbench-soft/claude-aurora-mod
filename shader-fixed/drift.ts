// The camera drifts: a slow sway to the sides with a little rise and fall. The land and the
// pines are drawn once, with their depth, so each frame finds for every pixel the point of
// that drawing the moved camera sees there. Near trees slide past far ridges: real parallax,
// at the full quality of the one drawing.
import { clamp, min, sin, size, vec2, vec4 } from 'claude-code/shader'
import { T } from './daylight'
import { pines } from './pines'
import { relief } from './relief'

/** How far the camera stands from its home, in world units: right and up. */
export const SWAY = vec2(0.2 * sin(T * 0.07), 0.05 * sin(T * 0.045 + 1))
/** The view's focal length, as in `view`, and the depth of the nearest thing drawn. */
const FOCAL = 1.5
const NEAREST = 7
const STEPS = 16

/** The shift on screen, in screen heights, of a point at depth `z`. */
export const shiftAt = (z: number) => vec2((SWAY * FOCAL) / z)

/** The depth of what the one drawing holds at `uv`: a pine, the land behind it, or the sky. */
const depthAt = (uv: vec2, forward: number) => {
  const land = vec4(relief.sample(uv))
  const tree = vec4(pines.sample(uv))
  const ground = land.y > 0.5 ? land.x * forward : 1000

  return tree.x > 0.3 ? min(tree.y, ground) : ground
}

/**
 * Where in the one drawing the moved camera's pixel at `uv` looks. It walks from the largest
 * shift, a thing at the nearest depth, to none, and stops at the first point near enough
 * to have slid that far. `forward` is the view ray's z.
 */
export const drifted = (uv: vec2, forward: number) => {
  const reach = vec2(shiftAt(NEAREST) * vec2(size.y / size.x, 1))
  let found = vec2(uv)
  let open = 1
  for (let i = 0; i < STEPS; i += 1) {
    const part = 1 - i / STEPS
    const at = vec2(uv + reach * part)
    const slid = NEAREST / depthAt(at, forward)
    if (open > 0.5 && slid >= part) {
      found = vec2(uv + reach * clamp(slid, part, part + 1 / STEPS))
      open = 0
    }
  }

  return found
}
