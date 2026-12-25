// The flight: the camera flies like a drone, a new route each lap, picked by the lap's number. Every route
// leaves home and comes back the same way, so laps join smoothly. Between, it rounds a summit, drops
// through the saddle, skims the lake, or flies low down the valley behind home over its river. It faces the range, but for the valley. While the climbers' flag stands on
// the left summit (`places`), every other lap swings round it, close.
// It leans toward the mouse (`drift`): a small turn, and a little up or down. The wheel over the band moves it along its heading (`ZOOM`), and a sideways drag turns it all the way round (`SPIN`).
// The camera is worked out once a frame into three buffers of one texel, which every other engine reads.
// A shader holds 24 passes, so the texel with the heading also holds the sky's color overhead.
import { abs, buffer, clamp, cos, dot, floor, fract, max, min, mix, sin, size, still, time, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { HORIZON, LEAN, PARKED, SPIN, ZOOM } from './drift'
import { hash1 } from './noise'
import { flagUpAt } from './places'
import { homeOf, HOMES, partsAt } from './roster'
import { struck, travelled } from './travel'

/** Seconds a lap takes. */
const LAP = 210
const STOPS = 19
/** The route a lap flies: a draw from its number, moved on by one when the lap before drew the same. The first lap is the figure of eight. */
const LAP_NO = floor(time / LAP)
const DRAW = vec2(floor(hash1(vec2(LAP_NO, LAP_NO - 1)) * 4))
const DRAWN = DRAW.x === DRAW.y ? (DRAW.x + 1) % 4 : DRAW.x
// While the flag stands every other lap rounds it; else every third lap flies down the valley behind home, as well as its draws.
const ROUTE = flagUpAt(LAP_NO * LAP) && LAP_NO % 2 < 0.5 ? 4 : LAP_NO % 3 > 1.5 ? 3 : DRAWN
// The first two stops and the last are the same in every route, so the table holds them once.
const way = (k: number) => {
  const stop = k % STOPS

  // The two return trips retrace parts of the figure of eight in reverse.
  const row = ROUTE < 1 ? stop + 1 : ROUTE < 2 ? (stop < 8 ? 21 - stop : stop + 12)
    : ROUTE < 3 ? (stop < 10 ? 13 - stop : stop + 20) : stop + 16 * ROUTE - 12

  const index = stop < 2 ? stop : stop > 17 ? 2 : row
  const { a, b } = partsAt(floor(index / 2))

  return vec4((index % 2 < 1 ? vec4(a.x, b.x, a.y, b.y) : vec4(a.z, b.z, a.w, b.w)) / 10)
}

// A smooth curve through the waypoints. With reduced motion, and in the 2D view (`PARKED`), the camera stays home.
const flown = () => {
  const at = fract(time / LAP) * (1 - max(still, PARKED)) * STOPS
  const leg = floor(at)
  const s = at - leg
  // Shift the four stops through one copy of the route lookup.
  let a = vec4(0)
  let b = vec4(0)
  let c = vec4(0)
  let d = vec4(0)
  for (let k = 0; k < 4; k += 1) {
    a = b
    b = c
    c = d
    d = way(leg + STOPS - 1 + k)
  }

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
/** The camera for this frame, each worked out once: where it is and its heading. */
export const pose: Buffer = buffer(ONE, () => {
  // Parked stands low over the lake's east end, on the flight's own low run, and looks back west along the water: the
  // village on the far shore is 4.5 away, and the left summit behind it still fits under the top of the view.
  const f = mix(flown(), vec4(2.4, 0.8, 9.6, -1.35), PARKED)

  const w = f.w + SPIN

  return vec4(f + vec4(sin(w) * DOLLY.x, LEAN.y * 0.07 + DOLLY.y, cos(w) * DOLLY.x, LEAN.x * 0.15 + SPIN))
})
/** The homes sorted from the farthest to the nearest, seen along `ahead`, since the app draws cards in the order of their numbers. Each home counts how
 * many stand farther. The next frame's texel `k` past those looks up which home counted `k`. */
const sorted = (k: number, ahead: vec2) => {
  let count = 0
  let mine = 0
  for (let j = -1; j < HOMES; j += 1) {
    const n = j < 0 ? k : j
    if (k > HOMES - 0.5) {
      count = abs(vec4(heading.at(vec2(5 + HOMES + n, 0))).x - k + HOMES) < 0.5 && j > -1 ? j + 22 : count
    } else {
      // What a paddock or a pier holds is drawn over it.
      const far = dot(vec4(heading.at(vec2(5 + n, 0))).xy, ahead) + (n === 29 || (n > 34 && n < 37) ? 0.25 : 0) + n * 0.0001
      mine = j < 0 ? far : mine
      count += far > mine ? 1 : 0
    }
  }

  return count
}
/** A row of texels in one pass. The first five: the heading's sine with the sky overhead, a free one, how far the camera has flown (`travel`), where it was with the trees' first row (`groveRow`), the lightning's place.
 * Then where each home stands, and the order they are drawn in (`sorted`). */
export const heading: Buffer = buffer({ size: [5 + 3 * HOMES, 1], float: 32, filter: 'nearest' }, p => {
  const cam = vec4(pose.at(vec2(0, 0)))

  return p.cell.x < 0.5 ? vec4(sin(cam.w), skyColor(vec3(0, 1, 0))) : p.cell.x < 2.5 ? travelled(cam, vec4(heading.at(vec2(2, 0))), vec4(heading.at(vec2(3, 0)))) : p.cell.x < 3.5 ? vec4(cam.xz, groveRow(cam.z, cos(cam.w)), 0) : p.cell.x < 4.5 ? struck(cam, vec4(heading.at(vec2(4, 0)))) : p.cell.x < 4.5 + HOMES ? homeOf(floor(p.cell.x) - 5 + 22) : vec4(sorted(floor(p.cell.x) - 5 - HOMES, vec2(sin(cam.w), cos(cam.w))), 0, 0, 0)
})
/** Where home `i` stands (`homeOf`). */
export const homeAt = (i: number) => vec4(heading.at(vec2(i - 17, 0)))
/** The home drawn as number `k`. */
export const farthest = (k: number) => vec4(heading.at(vec2(5 + 2 * HOMES + k, 0))).x
const CAMERA = vec4(pose.at(vec2(0, 0)))
const HEADING = vec4(heading.at(vec2(0, 0)))
// The drag turns the camera all the way round, so the cosine comes from the heading itself.
const TURN = vec2(cos(CAMERA.w), sin(CAMERA.w))
/** The sky straight overhead: it lights the land, the trees and the water. */
export const OVERHEAD = vec3(HEADING.yzw)

/** Where the camera is, and its heading. */
export const EYE = vec3(CAMERA.xyz)
export const YAW = CAMERA.w
/** The flight draws just the window. The fixed view needs a wider frame for panning. */
export const MARGIN = 1
/** The camera's right and forward, both level: it turns but does not roll or tip. */
export const RIGHT = vec3(TURN.x, 0, -TURN.y)
export const AHEAD = vec3(TURN.y, 0, TURN.x)
/** How far the sky's flat layers slide across the screen for this heading, in screen heights. */
export const PAN = 1.5 * YAW

/** The ray through a screen point, 1.5 long forward: `EYE + lens * depth / 1.5` is the point `depth` ahead. The horizon starts under the screen and rises to its place (`drift`). */
export const lens = (point: vec2) =>
  vec3(RIGHT * ((point.x - size.x * 0.5) / size.y) + vec3(0, point.y / size.y - HORIZON, 0) + AHEAD * 1.5)
