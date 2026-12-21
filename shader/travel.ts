// How far the camera has flown, summed frame by frame, so the snow and the rain can hang in the air (`snow`, `storm`).
// A turn changes which way is right, so the sum follows the path: the camera's place alone can't give it.
import { cos, first, fract, sin, vec4 } from 'claude-code/shader'

/** The cells a snow layer shifts for one world unit sideways or up: the layer of 24 cells a screen height is 4 units away. */
export const CELLS = 9
/** The share of the gap between two snow layers that one unit forward brings each layer nearer. */
const NEARER = 6 / 17

/** The sum after this frame for the camera `cam`, its place and heading, which was at `from`. In y the layers flown forward, in z the cells flown to the right. */
// In x the same cells for the snow. Its layers turn with the heading before they grow, so a step forward adds the share that keeps the growth about the screen's middle.
export const travelled = (cam: vec4, was: vec4, from: vec4) => {
  const dx = cam.x - from.x
  const dz = cam.z - from.y
  const right = (dx * cos(cam.w) - dz * sin(cam.w)) * CELLS
  const nearer = (dx * sin(cam.w) + dz * cos(cam.w)) * NEARER

  return first ? vec4(0) : vec4(fract((was.x + right + nearer * 25.5 * cam.w) / 4096) * 4096, fract((was.y + nearer) / 4) * 4, fract((was.z + right) / 4096) * 4096, 0)
}
