// The colors of the figures and the buildings, and the simplest shapes: an ellipse and a box, each a signed distance.
import { abs, length, max, min, mix, smoothstep, step, vec2, vec3 } from 'claude-code/shader'
import { NIGHT, TWILIGHT } from './daylight'

/** The materials. They are as dark as fur, timber and cloth are beside the trees' needles: brighter ones stand out like stickers. */
export const STONE = vec3(0.2, 0.2, 0.19)
export const WOOD = vec3(0.105, 0.065, 0.036)
/** The paints of the Lofoten cabins, worn by the weather, the grey of bare boards, and the roofs of slate and turf. */
export const FALU = vec3(0.37, 0.045, 0.025)
export const LIME = vec3(0.62, 0.61, 0.56)
export const OCHRE = vec3(0.5, 0.28, 0.07)
export const DRIFTWOOD = vec3(0.17, 0.16, 0.137)
export const SLATE = vec3(0.05, 0.052, 0.06)
export const TURF = vec3(0.075, 0.1, 0.03)
/** A window: a dark pane by day that glows from dusk to dawn, bright enough to show in the night's own light. */
export const LAMP = vec3(vec3(0.03, 0.03, 0.035) + vec3(1, 0.62, 0.28) * 3.5 * smoothstep(0, 0.6, NIGHT + TWILIGHT * 0.5))

/** The first material for `k` 0, the second for 1, the third for 2. A chain of two choices came out black on Metal. */
export const oneOf = (k: number, a: vec3, b: vec3, c: vec3) => vec3(mix(mix(a, b, step(0.5, k)), c, step(1.5, k)))

/** The cover of a part at signed distance `d`, with `e` the blur of a pixel. */
export const fill = (d: number, e: number) => smoothstep(e, -e, d)
/** Distance to an ellipse round `c` with radii `r`, close to true near its edge. */
export const ellipse = (p: vec2, c: vec2, r: vec2) => (length(vec2((p - c) / r)) - 1) * min(r.x, r.y)
/** Distance to a box round `c`, `h` its half size. */
export const box = (p: vec2, c: vec2, h: vec2) => {
  const q = vec2(abs(p - c) - h)

  return length(vec2(max(q, vec2(0)))) + min(max(q.x, q.y), 0)
}
