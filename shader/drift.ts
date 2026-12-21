// The camera leans toward the mouse, as a camera with weight would: it starts slowly, drifts on for about
// 5 seconds after the mouse stops, passes its goal by a hair and settles. The app hands the shader its pointers, so the lean is kept here,
// in one texel that holds the lean and its speed, and a spring pulls it toward the pointer each frame.
import { buffer, clamp, dt, first, max, min, pointers, smoothstep, still, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

/** How fast the spring pulls, a second, and how much it is damped: 1 would not pass the goal at all. */
const PULL = 1.1
const GRIP = 0.8

/** Where the first live pointer is, from -1 to 1 each way, y up. The middle with no pointer, or under Reduce Motion. */
const aim = () => {
  let to = vec2(0, 0)
  let found = 0
  for (const mouse of pointers) {
    if (found < 0.5 && mouse.gone < 0.001) {
      to = vec2(vec2(mouse.where.xy) * 2 - 1)
      found = 1
    }
  }

  return vec2(to * (1 - still))
}

/** The lean in xy and its speed in zw. The second texel counts the seconds since the first frame, up to a minute. */
export const lean: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const was = vec4(lean.at(vec2(0, 0)))
  const step = min(dt, 0.05)
  if (p.cell.x > 0.5) {
    return first ? vec4(0, 0, 0, 0) : vec4(min(vec4(lean.at(vec2(1, 0))).x + step, 60), 0, 0, 0)
  }
  const speed = vec2(was.zw + (vec2(aim() - was.xy) * PULL * PULL - was.zw * 2 * GRIP * PULL) * step)

  return first ? vec4(0, 0, 0, 0) : vec4(was.xy + speed * step, speed)
})
/** The lean this frame, from -1 to 1 each way and a hair past. The clamp tells the cost check its range. */
export const LEAN = vec2(clamp(vec2(vec4(lean.at(vec2(0, 0))).xy), -1.1, 1.1))

// The flight opens on the sky alone and tilts down to the land: the still scene under the shader shows only sky at first.
const SPENT = clamp(vec4(lean.at(vec2(1, 0))).x, 0, 60)
/** How far the horizon sits below its place, in screen heights: 0.8 at the start, 0 after an eased 6 seconds, 0 under Reduce Motion. */
export const DIP = 0.8 * (1 - smoothstep(0.4, 6.4, SPENT)) * (1 - still)
/** 1 while the camera tilts down, 0 once the land is near its place. */
export const TILTING = smoothstep(0, 0.25, DIP)
/** The horizon's height on the screen. It sits low, leaving the sky for the aurora. */
export const HORIZON = 0.29 - DIP
/** The picture fades in over the still scene's sky, so the swap shows no jump. */
export const FADE_IN = max(still, smoothstep(0, 1.2, SPENT))
