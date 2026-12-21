// The land, and the one place to change it. Every other engine reads only
// `ground` (height at a point), `EYE`, `view` and `FAR`, so a new terrain is a
// new `ground` here: the march, the light, the forest and the snow follow it.
import { clamp, dot, exp, max, mix, normalize, smoothstep, size, vec2, vec3 } from 'claude-code/shader'
import { eroded, ridged } from './noise'

/** Where the camera stands, and how far the land is drawn. */
export const EYE = vec3(0, 1.7, 0)
export const FAR = 140

/** Where the two highest summits stand on the screen: x from the middle, y from the bottom, in screen heights. */
export const SUMMIT_LEFT = vec2(-0.368, 0.555)
export const SUMMIT_RIGHT = vec2(0.154, 0.535)

/** The ray through a screen point; the horizon sits low, leaving the sky for the aurora. */
export const view = (point: vec2) =>
  vec3(normalize(vec3((point.x - size.x * 0.5) / size.y, point.y / size.y - 0.5 + 0.21, 1.5)))

/** The land is drawn once this much wider than the window, so a turned camera still finds land at the edges. */
export const MARGIN = 1.2
/** And this much taller, for the same reason. */
export const MARGIN_Y = 1.1
/** The ray through a point of that wider drawing. */
export const bakedView = (point: vec2) => view(vec2(size * 0.5 + vec2(point - size * 0.5) * vec2(MARGIN, MARGIN_Y)))

/** Low near the camera, full height in the middle distance, gone past it: the far ranges are `ranges`. */
const shape = (z: number) => mix(0.1, 1, smoothstep(1, 16, z)) * (1 - smoothstep(25, 31, z))

/** Ranges of ridged peaks where a broad mask rises, on rolling eroded foothills. `detail` 1 adds fine octaves. */
export const ground = (p: vec2, detail: number) => {
  // One more massif on the right, so the range runs the width of the view.
  const c = vec2((p - vec2(11, 24)) / vec2(7, 5))
  const mask = max(smoothstep(-0.75, 0.2, eroded(vec2(p * 0.075 + vec2(1.3, 2.9)), 4)), 0.9 * exp(-dot(c, c)))
  // The leftmost summit is held down, so the range does not lean on its left end.
  const left = (p.x / max(p.y, 1) + 0.42) / 0.14
  const peak = ridged(vec2(p * 0.13 + vec2(5.2, 1.7)), detail) * mask * (1 - 0.12 * clamp(1 - left * left, 0, 1))
  const hills = eroded(vec2(p * 0.16 + vec2(3.1, 7.7)), 4)
  // The fourth power pulls only the highest crests up, into sharp summits.
  const height = 0.35 + 0.36 * hills + 3 * peak + 2.6 * peak * peak * peak * peak

  return height * shape(p.y) - 4 * smoothstep(25, 32, p.y)
}
