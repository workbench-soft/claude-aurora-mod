// The flight: the camera flies like a drone, a new route each lap, picked by the lap's number. Every route
// leaves home and comes back the same way, so laps join smoothly. Between, it rounds a summit, drops
// through the saddle, skims the lake, or flies low down the valley behind home over its river and village. It faces the range, but for the valley. While the climbers' flag stands on
// the left summit (`places`), every other lap swings round it, close.
// It leans toward the mouse (`drift`): a small turn, and a little up or down. The wheel over the band moves it along its heading (`ZOOM`), and a sideways drag turns it all the way round (`SPIN`).
// The camera is worked out once a frame into three buffers of one texel, which every other engine reads.
// A shader holds 24 passes, so the texel with the heading also holds the sky's color overhead.
import { buffer, clamp, cos, dot, floor, fract, max, min, mix, sin, size, sqrt, still, table, time, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { HORIZON, LEAN, PARKED, SPIN, ZOOM } from './drift'
import { flagUpAt } from './places'
import { struck, travelled } from './travel'

/** Seconds a lap takes. */
const LAP = 210
const STOPS = 19
/** Five routes of 19 waypoints: x, height, z, and the heading in radians, 0 facing north along z. The real stars of `night`
 *  follow in the rows after them, since the shader has no pass for a table of its own. */
const WAY = table([
  // The figure of eight round both summits.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [-0.8, 2.3, 9, 0], [-1, 2.95, 13.4, 0.05], [-1.3, 2.4, 16.6, 0.45],
  [0.8, 3, 17.7, 0.5], [3, 3.6, 17.8, -0.2], [6.1, 2.5, 15.2, -0.9], [7.9, 1.9, 11, -1.35], [6.2, 1.6, 7, -0.9],
  [2.6, 1.6, 5, -0.35], [-0.6, 1.9, 7.5, -0.05], [-1, 2.95, 13, 0], [-1.9, 2.8, 15.9, -0.6], [-4.9, 3.5, 15, -1.2],
  [-7.6, 2.3, 12.6, -0.3], [-8.4, 1.9, 8.6, 0.75], [-6, 1.7, 4.6, 0.55], [-2.5, 1.7, 1.2, 0.25],
  // Round the left summit the other way, back through the saddle, a dive to the lake and a low run up the river.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [-3.2, 1.8, 4.4, 0.35], [-6, 1.7, 4.6, 0.55], [-8.4, 1.9, 8.6, 0.75],
  [-7.6, 2.3, 12.6, -0.3], [-4.9, 3.5, 15, -1.2], [-1.9, 2.8, 15.9, -0.6], [-1, 2.95, 13.2, 0], [-1.4, 1.5, 10.9, 0.15],
  [-2.2, 0.8, 9.4, 0.3], [-0.2, 0.75, 9.45, 0.95], [2.4, 0.8, 9.6, 1.2], [4.8, 1.3, 9.4, 0.6], [6, 1.8, 7.4, -0.4],
  [3.6, 1.7, 5, -0.6], [0.8, 2.3, 3.6, -0.2], [-1.2, 2.3, 2.4, 0.1], [-2.5, 1.7, 1.2, 0.25],
  // Round the right summit the other way, down through the saddle, then a skim over the lake.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [2.6, 1.6, 5, -0.35], [6.2, 1.6, 7, -0.9], [7.9, 1.9, 11, -1.35],
  [6.1, 2.5, 15.2, -0.9], [3, 3.6, 17.8, -0.2], [0.8, 3, 17.7, 0.5], [-1.3, 2.4, 16.6, 0.45], [-1, 2.95, 13.4, 0.05],
  [-2.4, 2, 11.6, 0.6], [-3.6, 0.9, 9.9, 0.9], [-1.6, 0.7, 9.5, 0.6], [0.2, 1, 8.9, -0.1], [0.4, 1.9, 7, -0.4],
  [-0.6, 2.5, 5, -0.2], [-1.6, 2.4, 3.4, 0], [-2.2, 2, 2.2, 0.15], [-2.5, 1.7, 1.2, 0.25],
  // North, round to the south, down the valley behind home low over the river and the village, a turn at its head, and back.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [1, 2, 5, 2], [1, 2, 2, 3], [0, 2, -2, 3],
  [0, 1, -6, 3], [-0.5, 1, -9, 3], [-0.5, 1, -12, 3], [-1, 1, -14, 3], [-1, 1, -17, 3],
  [-1, 1, -19, 2], [0, 2, -17, 1], [0, 2, -14, 0], [0, 2, -9, 0], [0, 2, -6, 0],
  [0, 2, -3, 0], [-1, 2, 0, 0], [-2, 2, 1, 0], [-2.5, 1.7, 1.2, 0.25],
  // Up to the flag on the left summit, an arc round its south side and its west flank, back over the top and home.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [-0.8, 2.4, 8, -0.1], [-1.2, 3.1, 10.6, -0.25], [-1.4, 3.8, 11.9, -0.75],
  [-2.2, 4.2, 12.2, -0.6], [-3.1, 4.35, 12.25, -0.12], [-4, 4.3, 12.5, 0.5], [-4.7, 4.2, 13.3, 1.2], [-4.9, 4.4, 14.3, 1.45],
  [-4.3, 4.8, 15.4, 0.9], [-2.6, 4.6, 15.6, 0.2], [-1.6, 4.3, 14.6, -0.6], [-1, 3.5, 12.6, -1], [-0.6, 2.8, 10, -0.5],
  [-1, 2.4, 7, -0.2], [-1.6, 2.1, 4.6, 0], [-2.1, 1.9, 2.8, 0.15], [-2.5, 1.7, 1.2, 0.25],
  // The real stars, written by scripts/pack-stars.mts.
  [3901128, 15523076, 9220489, 16445959],
  [15406837, 3543321, 1388977, 7639470],
  [13007533, 704533, 6437078, 12841234],
  [10052330, 221306, 7247674, 1446425],
  [5712278, 8868182, 9058622, 2237238],
  [6123702, 16626102, 12116830, 3818050],
  [11420378, 7924498, 751846, 5000259],
  [10334626, 10818258, 5173822, 4344643],
  [10655362, 3197382, 6232434, 5395283],
  [13580978, 10913346, 14217102, 5724764],
  [10958622, 1737238, 1122422, 6644330],
  [7009942, 3881122, 14046346, 6519164],
  [6604626, 1004498, 12690662, 7566205],
  [11287222, 13719894, 13103906, 8685954],
  [1451142, 5661222, 1716898, 8622994],
  [16584970, 2425782, 2410182, 9671322],
  [10528258, 4101670, 729098, 10790561],
  [229706, 15423314, 1824126, 11250860],
  [7081354, 4223338, 2576942, 11052467],
  [604030, 2066938, 1124650, 12236986],
  [4624302, 2202574, 1306990, 12105649],
  [131594, 12489038, 4387766, 12169672],
  [14717086, 13569074, 16417410, 12894917],
  [5453602, 1708410, 9933038, 12763585],
  [1483206, 14602898, 10122170, 12896455],
  [12789178, 14123650, 6533250, 13162968],
  [385342, 15952006, 10949014, 14275539],
  [6481222, 7826330, 9945698, 14341074],
  // The end of the real stars.
])
export const STARS = WAY
/** The route a lap flies: a draw from its number, moved on by one when the lap before drew the same. The first lap is the figure of eight. */
const draw = (lap: number) => floor(fract(sin(lap * 127.1) * 43758.5453) * 4)
const LAP_NO = floor(time / LAP)
const DRAWN = draw(LAP_NO) === draw(LAP_NO - 1) ? (draw(LAP_NO) + 1) % 4 : draw(LAP_NO)
// While the flag stands every other lap rounds it; else every third lap flies down the valley behind home, as well as its draws.
const ROUTE = flagUpAt(LAP_NO * LAP) && LAP_NO % 2 < 0.5 ? 4 : LAP_NO % 3 > 1.5 ? 3 : DRAWN
const way = (k: number) => vec4(WAY.at(ROUTE * STOPS + (k % STOPS)))

/** Where a world point shows for a camera: x from the middle plus the pan, y from the bottom, in screen heights. Off screen when behind. */
const seen = (world: vec3, cam: vec4) => {
  const to = vec3(world - cam.xyz)
  const depth = to.x * sin(cam.w) + to.z * cos(cam.w)

  return depth < 1 ? vec2(99, 99) : vec2(((to.x * cos(cam.w) - to.z * sin(cam.w)) / depth + cam.w) * 1.5, (to.y / depth) * 1.5 + 0.305)
}

// A smooth curve through the waypoints. With reduced motion, and in the 2D view (`PARKED`), the camera stays home.
const flown = () => {
  const at = fract(time / LAP) * (1 - max(still, PARKED)) * STOPS
  const leg = floor(at)
  const s = at - leg
  const a = way(leg + STOPS - 1)
  const b = way(leg)
  const c = way(leg + 1)
  const d = way(leg + 2)

  return vec4(0.5 * (2 * b + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - 3 * c + d - a) * s * s * s))
}
/** The first row of the trees' grove (`pines`) that the draw takes for a camera at `z` facing `north` (the heading's
 *  cosine), counted from the belt ahead: 0 to -125. It takes the 17.4 units in front: from 3 behind the camera facing north
 *  to 3 behind facing south. Rows that would cover the bare middle round home slide past it, three times as fast as the camera. */
const groveRow = (z: number, north: number) => {
  const front = z - 3 + (north - 1) * 5.7
  const start = max(front, min(6.4, 3 * front + 12.8))

  return clamp(floor((min(start, max(-23.8, 3 * start + 22)) - 6.4) / (56 / 228)), -125, 0)
}
const ONE = { size: [1, 1], float: 32, filter: 'nearest' } as const
/** How far the zoom moves the camera along its heading, and how far up: 1 forward when close, 3 back and 0.9 up, clear of the slopes behind, when far. */
const DOLLY = vec2(max(ZOOM, 0) - max(-ZOOM, 0) * 3, max(ZOOM, 0) * 0.15 + max(-ZOOM, 0) * 0.9)
/** The camera for this frame, each worked out once: where it is and its heading, the heading's sine with the sky overhead, the two summits on screen. */
export const pose: Buffer = buffer(ONE, () => {
  // Parked stands low over the lake's east end, on the flight's own low run, and looks back west along the water: the
  // village on the far shore is 4.5 away, and the left summit behind it still fits under the top of the view.
  const f = vec4(mix(flown(), vec4(2.4, 0.8, 9.6, -1.35), PARKED))

  const w = f.w + SPIN

  return vec4(f + vec4(sin(w) * DOLLY.x, LEAN.y * 0.07 + DOLLY.y, cos(w) * DOLLY.x, LEAN.x * 0.15 + SPIN))
})
/** Five texels in one pass: the heading's sine with the sky overhead, the two summits on screen, how far the camera has flown (`travel`), where it was with the trees' first row (`groveRow`), the lightning's place. */
export const heading: Buffer = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, p => {
  const cam = vec4(pose.at(vec2(0, 0)))

  return p.cell.x < 0.5 ? vec4(sin(cam.w), skyColor(vec3(0, 1, 0))) : p.cell.x < 1.5 ? vec4(seen(vec3(-3.31, 3.93, 13.69), cam), seen(vec3(1.31, 3.63, 12.31), cam)) : p.cell.x < 2.5 ? travelled(cam, vec4(heading.at(vec2(2, 0))), vec4(heading.at(vec2(3, 0)))) : p.cell.x < 3.5 ? vec4(cam.xz, groveRow(cam.z, cos(cam.w)), 0) : struck(cam, vec4(heading.at(vec2(4, 0))))
})
const CAMERA = vec4(pose.at(vec2(0, 0)))
const HEADING = vec4(heading.at(vec2(0, 0)))
// The drag turns the camera all the way round, so the cosine comes from the heading itself.
const TURN = vec2(cos(CAMERA.w), sin(CAMERA.w))
/** The sky straight overhead: it lights the land, the trees and the water. */
export const OVERHEAD = vec3(HEADING.yzw)
const SUMMITS = vec4(heading.at(vec2(1, 0)))

/** Where the camera is, and its heading. */
export const EYE = vec3(CAMERA.xyz)
export const YAW = CAMERA.w
/** The camera's right and forward, both level: it turns but does not roll or tip. */
export const RIGHT = vec3(TURN.x, 0, -TURN.y)
export const AHEAD = vec3(TURN.y, 0, TURN.x)
/** How far the sky's flat layers slide across the screen for this heading, in screen heights. */
export const PAN = 1.5 * YAW

/** The ray through a screen point, 1.5 long forward: `EYE + lens * depth / 1.5` is the point `depth` ahead. The horizon starts under the screen and rises to its place (`drift`). */
export const lens = (point: vec2) =>
  vec3(RIGHT * ((point.x - size.x * 0.5) / size.y) + vec3(0, point.y / size.y - HORIZON, 0) + AHEAD * 1.5)

/** The two highest summits on the screen, for the clouds that sit on them. */
export const SUMMIT_LEFT = vec2(SUMMITS.xy)
export const SUMMIT_RIGHT = vec2(SUMMITS.zw)
/** How far ahead of the camera each of the two stands. */
export const SUMMIT_REACH = vec2(dot(vec3(vec3(-3.31, 3.93, 13.69) - EYE), AHEAD), dot(vec3(vec3(1.31, 3.63, 12.31) - EYE), AHEAD))
