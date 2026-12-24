// The land, and the one place to change it. Every other engine reads only
// `ground` (height at a point), `EYE`, `view` and `FAR`, so a new terrain is a
// new `ground` here: the march, the light, the forest and the snow follow it.
import { abs, clamp, cos, dot, exp, floor, max, mix, normalize, PI, sin, smoothstep, size, vec2, vec3 } from 'claude-code/shader'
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

/** The land is drawn once all the way round, by angle from north and by rise over the ground's distance, so a turn only moves
 * where the picture reads it. A buffer holds at most 2048 texels a side, so the ring lies in `STRIPS` strips of `SWEEP`
 * stacked down the buffer, each `OVERLAP` wider at both ends, so the filter never reads across a join. */
export const STRIPS = 3
export const SWEEP = (2 * PI) / 3
export const OVERLAP = 0.06
const STRIP_SPAN = SWEEP + 2 * OVERLAP
/** The rises a strip holds, from under the window's foot to over the highest summit. */
const RISE_LOW = -0.25
const RISE_HIGH = 0.33
/** How far one screen height moves in a baked layer: x across, y up. */
export const BAKE = vec2(1 / 1.5 / STRIP_SPAN, 1 / 1.5 / (RISE_HIGH - RISE_LOW) / STRIPS)
/** One baked texel: x its angle, y its rise. */
export const TEXEL = vec2(STRIP_SPAN / size.x, ((RISE_HIGH - RISE_LOW) * STRIPS) / size.y)
/** The ray a baked texel holds. */
export const bakedView = (point: vec2) => {
  const uv = vec2(point / size)
  const k = clamp(floor(uv.y * STRIPS), 0, STRIPS - 1)
  const angle = k * SWEEP - PI - OVERLAP + uv.x * STRIP_SPAN

  return vec3(normalize(vec3(sin(angle), mix(RISE_LOW, RISE_HIGH, uv.y * STRIPS - k), cos(angle))))
}
/** Where the baked layers hold the ray at `angle` from north, rising `rise` over its distance on the ground. A ray over the
 * highest rise a strip holds is sky: it answers y 9, past every strip, so no land from the next strip shows in the sky. */
export const bakedAt = (angle: number, rise: number) => {
  const a = angle - 2 * PI * floor((angle + PI) / (2 * PI))
  const k = clamp(floor((a + PI) / SWEEP), 0, STRIPS - 1)
  const up = (max(rise, RISE_LOW) - RISE_LOW) / (RISE_HIGH - RISE_LOW)

  return vec2((a + PI - k * SWEEP + OVERLAP) / STRIP_SPAN, up < 0.98 ? (k + up) / STRIPS : 9)
}
/** A ray seen with the camera turned `heading` from north. */
export const turnedBy = (rd: vec3, heading: number) => vec3(rd.x * cos(heading) + rd.z * sin(heading), rd.y, rd.z * cos(heading) - rd.x * sin(heading))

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

  // How far out a point lies, the same in every direction, so the range rings home; ahead it is z, as it always was.
  const out = max(abs(p.y), abs(p.x) - 2)

  return height * shape(out) - 4 * smoothstep(25, 32, out)
}
