// The camera answers the mouse, as a camera with weight would. It looks a little toward the pointer: most of
// that at once, the rest over a few seconds. With the pointer near an edge of the window it keeps panning
// that way, slowing to a stop at the scene's limit. Left alone it floats back to a slow wander of its own.
// The app hands the shader its pointers, but drops one that rests, so the last place is kept too.
// The state sits here, in six texels, stepped each frame. Texel 3 counts the seconds since the first frame, for the opening tilt. Texel 4 eases the zoom: the band's wheel (`zoom` in `values`) plus drags on the bare backdrop, kept in texel 5.
import { abs, buffer, clamp, dt, exp, first, max, min, pointers, sin, smoothstep, still, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

/** Where the edge zone starts, 1 being the window's edge, and the pan's top speed, in ranges a second. */
const EDGE = 0.7
/** How far the pan moves for a drag over the whole window's width, so the land roughly keeps under the finger. */
const GRAB = 2.4
const SPEED = 0.12

/** How fast the pan wants to go along one way: full speed at the window's edge, none at the scene's limit. */
const push = (m: number, at: number) => {
  const way = m > 0 ? 1 : -1

  return way * smoothstep(EDGE, 1, abs(m)) * SPEED * smoothstep(0, 0.3, 1 - at * way)
}

/** 1 in a chat that opened the backdrop before: it skips the tilt and opens on the land. `zoom` is the wheel's, -1 far to 1 close. */
import { isReturning, zoom } from './daylight'

/** Texel 0: the pan's place in xy and its speed in zw. Texel 1: the look toward the pointer, quick in xy and slow in zw. Texel 2: where the mouse last was. Texel 3: the seconds since the first frame, up to a minute. Texel 4: the zoom, eased. Texel 5: the zoom the drags have added. */
export const lean: Buffer = buffer({ size: [6, 1], float: 32, filter: 'nearest' }, p => {
  const step = min(dt, 0.05)
  // One pass over the pointers: the first live one is the mouse, and presses held on the bare backdrop drag, in z whether one is held.
  let seen = vec3(0, 0, 0)
  let drag = vec3(0, 0, 0)
  // Any held press, over the app's own parts too: a sideways drag turns the camera wherever it starts.
  let sweep = vec3(0, 0, 0)
  for (const q of pointers) {
    if (q.gone < 0.001) {
      seen = seen.z < 0.5 ? vec3(vec2(vec2(q.where.xy) * 2 - 1), 1) : seen
      drag = q.down > 0.5 && q.over < 0.5 ? vec3(drag + vec3(q.age > 0 ? vec2(q.where.xy - q.where.zw) : vec2(0, 0), 1)) : drag
      sweep = q.down > 0.5 ? vec3(sweep + vec3(q.age > 0 ? vec2(q.where.xy - q.where.zw) : vec2(0, 0), 1)) : sweep
    }
  }
  // A mouse that rests, or sits over the app's own panels, stays where it was last seen. Reduce Motion holds it in the middle.
  const m = vec2((seen.z > 0.5 ? seen.xy : vec4(lean.at(vec2(2, 0))).xy) * (1 - still))
  const pan = vec4(lean.at(vec2(0, 0)))
  const look = vec4(lean.at(vec2(1, 0)))
  // A held press turns the edge push off. Across, the pan follows the drag the way the land does, and a fling coasts on, slowing over about a second.
  const want = vec2(vec2(push(m.x, pan.x), push(m.y, pan.y)) * (1 - sweep.z))
  const flung = clamp((-sweep.x * GRAB) / max(step, 0.001), -3, 3)
  const coast = vec2(pan.zw + vec2(want - pan.zw) * vec2(1 - exp(-step / 1.1), 1 - exp(-step / 0.5)))
  // While held, the speed follows the drag over a few frames, so the fling on release is the hand's last speed, not one frame's jitter.
  const speed = vec2(sweep.z > 0.5 ? pan.z + (flung - pan.z) * (1 - exp(-step / 0.06)) : coast.x, coast.y)
  // With no push the pan floats back, over a minute or so, toward a slow figure of its own.
  const wander = vec2(sin(time * 0.11), sin(time * 0.077 + 1)) * 0.6 * (1 - still)
  const idle = 1 - smoothstep(0, 0.05, abs(want.x) + abs(want.y))
  const free = vec2(pan.xy + speed * step + vec2(wander - pan.xy) * (step / 25) * idle * (1 - sweep.z))
  const place = vec2(clamp(free, -1, 1))
  const quick = vec2(look.xy + vec2(m - look.xy) * (1 - exp(-step / 0.35)))
  const slow = vec2(look.zw + vec2(m - look.zw) * (1 - exp(-step / 1.6)))

  const spent = min(vec4(lean.at(vec2(3, 0))).x + step, 60)
  // A drag over the whole window's height moves the zoom from home to the end, on top of the band's wheel.
  const held = clamp(vec4(lean.at(vec2(5, 0))).x + drag.y * 2, -1, 1)
  const was = vec4(lean.at(vec2(4, 0))).x
  const eased = vec4(was + (clamp(zoom + held, -1, 1) - was) * (1 - exp(-step / 0.4)), 0, 0, 0)

  return first ? vec4(0, 0, 0, 0) : p.cell.x < 0.5 ? vec4(place, abs(free.x) > 1 ? 0 : speed.x, speed.y) : p.cell.x < 1.5 ? vec4(quick, slow) : p.cell.x < 2.5 ? vec4(m, 0, 0) : p.cell.x < 3.5 ? vec4(spent, 0, 0, 0) : p.cell.x < 4.5 ? eased : vec4(held, 0, 0, 0)
})
const PLACE = vec4(lean.at(vec2(0, 0)))
const LOOK = vec4(lean.at(vec2(1, 0)))
/** The zoom this frame, eased: -1 far, 0 home, 1 close. */
export const ZOOM = clamp(vec4(lean.at(vec2(4, 0))).x, -1, 1)
/** The lean this frame, from -1 to 1 each way: 0.85 pan and 0.15 look. The clamp tells the cost check its range. */
export const LEAN = vec2(clamp(vec2(PLACE.xy * 0.85 + (LOOK.xy * 0.6 + LOOK.zw * 0.4) * 0.15), -1, 1))

// The view opens on the sky alone and tilts down to the land: the still scene under the shader shows only sky at first.
const SPENT = clamp(vec4(lean.at(vec2(3, 0))).x, 0, 60)
/** How far the picture sits below its place, in screen heights: 0.8 at the start, 0 after an eased 6 seconds, 0 under Reduce Motion. */
export const DIP = 0.8 * (1 - smoothstep(0.4, 6.4, SPENT)) * (1 - still) * (1 - isReturning)
/** 1 while the camera tilts down, 0 once the land is near its place. */
export const TILTING = smoothstep(0, 0.25, DIP)
/** The picture fades in over the still scene's sky, so the swap shows no jump. */
export const FADE_IN = max(still, smoothstep(0, 1.2, SPENT))
/** The 2D view's camera stands still, as Parked's does. */
export const PARKED = 1
/** How far under the middle of its view the figures' cards may reach (`placed`): past the picture's lower edge wherever the mouse has it. */
export const HORIZON = 0.42
