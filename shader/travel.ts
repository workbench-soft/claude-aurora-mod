// How far the camera has flown, summed frame by frame, so the snow and the rain can hang in the air (`snow`, `storm`).
// A turn changes which way is right, so the sum follows the path: the camera's place alone can't give it.
// It also keeps where the sky was when the lightning struck, so the bolt stays in its place in the sky.
import { cos, dot, first, floor, fract, sin, vec2, vec3, vec4 } from 'claude-code/shader'
import { T } from './daylight'

/** The cells a snow layer shifts for one world unit sideways or up: the layer of 24 cells a screen height is 4 units away. */
export const CELLS = 9
/** The share of the gap between two snow layers that one unit forward brings each layer nearer. */
const NEARER = 6 / 17

/** The sum after this frame for the camera `cam`, its place and heading, which was at `from`. In y the layers flown forward, in z the cells flown to the right. */
// In x the same cells for the snow. Its layers turn with the heading before they grow, so a step forward adds the share that keeps the growth about the screen's middle.
export const travelled = (cam: vec4, was: vec4, from: vec4) => {
  const d = vec2(cam.xz - from.xy)
  const turn = vec2(cos(cam.w), sin(cam.w))
  const right = dot(d, vec2(turn.x, -turn.y)) * CELLS
  const nearer = dot(d, turn.yx) * NEARER
  const period = vec3(4096, 4, 4096)

  return first ? vec4(0) : vec4(fract((was.xyz + vec3(right, nearer, right) + vec3(nearer * 25.5 * cam.w, 0, 0)) / period) * period, 0)
}

/** The lightning's 3.5 second slot: each slot can bring one bolt (`storm`). */
export const STRIKE = floor(T / 3.5)
/** The texel after `was` for the camera `cam`: in x the slot, in y how far the sky had slid, `PAN`, when the slot began. */
export const struck = (cam: vec4, was: vec4) => !first && was.x === STRIKE ? was : vec4(STRIKE, 1.5 * cam.w, 0, 0)
