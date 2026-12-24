// The camera answers the mouse, as a camera with weight would. It looks a little toward the pointer: most of
// that at once, the rest over a few seconds. With the pointer near an edge of the window it keeps panning
// that way, slowing to a stop at the scene's limit. Left alone it floats back to a slow wander of its own.
// The app hands the shader its pointers, but drops one that rests, so the last place is kept too.
// The state sits here, in seven texels, stepped each frame. Texel 4 eases the zoom: the band's wheel (`zoom` in `values`) plus drags on the bare backdrop, kept in texel 5.
import { abs, buffer, clamp, dt, exp, first, max, min, pointers, sin, smoothstep, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

/** Where the edge zone starts, 1 being the window's edge, and the pan's top speed, in ranges a second. */
const EDGE = 0.7
/** How far the camera turns for a drag over the whole window's width, in radians: a full turn. */
const GRAB = 6.283
const SPEED = 0.25

/** How fast the pan wants to go along one way: full speed at the window's edge, none at the scene's limit. */
const push = (m: number, at: number) => {
  const way = m > 0 ? 1 : -1

  return way * smoothstep(EDGE, 1, abs(m)) * SPEED * smoothstep(0, 0.3, 1 - at * way)
}

/** 1 in a chat that opened the backdrop before: it skips the tilt and opens on the land. `zoom` is the wheel's, -1 far to 1 close. */
const { isParked, isReturning, zoom } = values({ isParked: [0, 1], isReturning: [0, 1], zoom: [-1, 1] })
/** 1 in the 2D view: the drone stands at home and only turns, leans and zooms. */
export const PARKED = isParked

/** Texel 0: the pan's place in xy and its speed in zw. Texel 1: the look toward the pointer, quick in xy and slow in zw. */
/** Texel 2: the seconds since the first frame, up to a minute. Texel 3: where the mouse last was. Texel 4: the zoom, eased. Texel 5: the zoom the drags have added. Texel 6: the spin, x the radians turned, y its speed. */
export const lean: Buffer = buffer({ size: [7, 1], float: 32, filter: 'nearest' }, p => {
  const step = min(dt, 0.05)
  // One pass over the pointers: the first live one is the mouse, and presses held on the bare backdrop drag, in z whether one is held.
  let seen = vec3(0, 0, 0)
  let drag = vec3(0, 0, 0)
  // Any held press, over the app's own parts too: a sideways drag turns the camera wherever it starts.
  let sweep = vec3(0, 0, 0)
  // x 1 when a press lifted on the bare backdrop under 0.4 s ago, y 1 on a new press's first frame there.
  let tap = vec2(0, 0)
  for (const q of pointers) {
    tap = vec2(q.down > 0.5 && q.over < 0.5 && q.gone > 0.001 && q.gone < 0.4 ? 1 : tap.x, q.down > 0.5 && q.over < 0.5 && q.gone < 0.001 && q.age < 0.001 ? 1 : tap.y)
    if (q.gone < 0.001) {
      seen = seen.z < 0.5 ? vec3(vec2(vec2(q.where.xy) * 2 - 1), 1) : seen
      drag = q.down > 0.5 && q.over < 0.5 ? vec3(drag + vec3(q.age > 0 ? vec2(q.where.xy - q.where.zw) : vec2(0, 0), 1)) : drag
      sweep = q.down > 0.5 ? vec3(sweep + vec3(q.age > 0 ? vec2(q.where.xy - q.where.zw) : vec2(0, 0), 1)) : sweep
    }
  }
  // A mouse that rests, or sits over the app's own panels, stays where it was last seen. Reduce Motion holds it in the middle.
  const m = vec2((seen.z > 0.5 ? seen.xy : vec4(lean.at(vec2(3, 0))).xy) * (1 - still))
  const pan = vec4(lean.at(vec2(0, 0)))
  const look = vec4(lean.at(vec2(1, 0)))
  // A held press turns the edge push off. Across, the drag spins the camera (texel 6), not the pan.
  const want = vec2(vec2(push(m.x, pan.x), push(m.y, pan.y)) * (1 - sweep.z))
  const speed = vec2(pan.zw + vec2(want - pan.zw) * (1 - exp(-step / 0.5)))
  // While held, the spin's speed follows the drag over a few frames, so a release keeps the hand's last speed; then it slows over about a second.
  const turn = vec4(lean.at(vec2(6, 0)))
  const flung = clamp((-sweep.x * GRAB) / max(step, 0.001), -12, 12)
  const spinning = sweep.z > 0.5 ? turn.y + (flung - turn.y) * (1 - exp(-step / 0.06)) : turn.y * exp(-step / 1.1)
  const spun = vec4(turn.x + spinning * step, spinning, 0, 0)
  // With no push the pan floats back, over a minute or so, toward a slow figure of its own.
  const wander = vec2(sin(time * 0.11), sin(time * 0.077 + 1)) * 0.6 * (1 - still)
  const idle = 1 - smoothstep(0, 0.05, abs(want.x) + abs(want.y))
  const place = vec2(clamp(vec2(pan.xy + speed * step + vec2(wander - pan.xy) * (step / 25) * idle * (1 - sweep.z)), -1, 1))
  const quick = vec2(look.xy + vec2(m - look.xy) * (1 - exp(-step / 0.35)))
  const slow = vec2(look.zw + vec2(m - look.zw) * (1 - exp(-step / 1.6)))

  const spent = vec4(min(vec4(lean.at(vec2(2, 0))).x + step, 60), 0, 0, 0)
  // A press that starts right after a tap zooms: up close, down far, the window's height from home to the end, on top of the band's wheel.
  // Any other press tilts: the picture follows the finger up and down, a screen height for the window's height. Texel 5 keeps the zoom in x, the mode in y, the tilt in z.
  const kept = vec4(lean.at(vec2(5, 0)))
  const zooming = drag.z < 0.5 ? 0 : tap.y > 0.5 ? tap.x : kept.y
  const held = clamp(kept.x + drag.y * 2 * zooming, -1, 1)
  const tilt = clamp(kept.z - drag.y * (1 - zooming), 0, 0.6)
  const was = vec4(lean.at(vec2(4, 0))).x
  const eased = vec4(was + (clamp(zoom + held, -1, 1) - was) * (1 - exp(-step / 0.4)), 0, 0, 0)

  return first ? vec4(0, 0, 0, 0) : p.cell.x < 0.5 ? vec4(place, speed) : p.cell.x < 1.5 ? vec4(quick, slow) : p.cell.x < 2.5 ? spent : p.cell.x < 3.5 ? vec4(m, 0, 0) : p.cell.x < 4.5 ? eased : p.cell.x < 5.5 ? vec4(held, zooming, tilt, 0) : spun
})
const PLACE = vec4(lean.at(vec2(0, 0)))
const LOOK = vec4(lean.at(vec2(1, 0)))
/** The turn the drags have given the camera, in radians, unbounded. */
export const SPIN = vec4(lean.at(vec2(6, 0))).x
/** The zoom this frame, eased: -1 far back, 0 home, 1 close. */
export const ZOOM = clamp(vec4(lean.at(vec2(4, 0))).x, -1, 1)
/** The lean this frame, from -1 to 1 each way: 0.7 pan and 0.3 look. The clamp tells the cost check its range. */
export const LEAN = vec2(clamp(vec2(PLACE.xy * 0.7 + (LOOK.xy * 0.6 + LOOK.zw * 0.4) * 0.3), -1, 1))

// The flight opens on the sky alone and tilts down to the land: the still scene under the shader shows only sky at first.
const SPENT = clamp(vec4(lean.at(vec2(2, 0))).x, 0, 60)
/** How far the horizon sits below its place, in screen heights: 0.8 at the start, 0 after an eased 6 seconds, 0 under Reduce Motion, plus the drags' tilt. */
const OPENING = 0.8 * (1 - smoothstep(0.4, 6.4, SPENT)) * (1 - still) * (1 - isReturning)
/** The tilt the drags have given, in screen heights: up to 0.6 toward the sky, and never past the resting place the other way, since the picture cuts the far ranges and the sky at fixed lines that hold only while the land sits at or under its place. */
const TILT = clamp(vec4(lean.at(vec2(5, 0))).z, 0, 0.6)
/** How far the land sits over the 2D view's horizon, in screen heights: the band and the prompt cover the window's foot, so the
 *  lake, the shore and the near trees stand above them. The picture's fixed lines (`main`) move up by as much. */
export const LIFT = 0.1
// Parked looks a little higher, so the summit over the village keeps some sky.
export const DIP = OPENING + TILT - LIFT + 0.08 * isParked
/** 1 while the camera tilts down, 0 once the land is near its place. */
export const TILTING = smoothstep(0, 0.25, OPENING)
/** The horizon's height on the screen. It sits low, leaving the sky for the aurora. */
export const HORIZON = 0.29 - DIP
/** The picture fades in over the still scene's sky, so the swap shows no jump. */
export const FADE_IN = max(still, smoothstep(0, 1.2, SPENT))
