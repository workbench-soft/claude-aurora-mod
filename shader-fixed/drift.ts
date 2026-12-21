// The camera leans toward the mouse, as a camera with weight would: it starts slowly, drifts on for about
// 5 seconds after the mouse stops, passes its goal by a hair and settles. The app hands the shader its pointers, so the lean is kept here,
// in one texel that holds the lean and its speed, and a spring pulls it toward the pointer each frame.
import { buffer, clamp, dt, first, min, pointers, sin, still, time, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

/** How fast the spring pulls, a second, and how much it is damped: 1 would not pass the goal at all. */
const PULL = 1.1
const GRIP = 0.8

/** Where the camera wants to lean, from -1 to 1 each way, y up: a slow wander of its own, plus the first live pointer. Still under Reduce Motion. */
const aim = () => {
  let to = vec2(0, 0)
  let found = 0
  for (const mouse of pointers) {
    if (found < 0.5 && mouse.gone < 0.001) {
      to = vec2(vec2(mouse.where.xy) * 2 - 1)
      found = 1
    }
  }

  const wander = vec2(sin(time * 0.11), sin(time * 0.077 + 1)) * 0.35

  return vec2((to * 0.65 + wander) * (1 - still))
}

/** The lean in xy and its speed in zw. */
export const lean: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, () => {
  const was = vec4(lean.at(vec2(0, 0)))
  const step = min(dt, 0.05)
  const speed = vec2(was.zw + (vec2(aim() - was.xy) * PULL * PULL - was.zw * 2 * GRIP * PULL) * step)

  return first ? vec4(0, 0, 0, 0) : vec4(was.xy + speed * step, speed)
})
/** The lean this frame, from -1 to 1 each way and a hair past. The clamp tells the cost check its range. */
export const LEAN = vec2(clamp(vec2(vec4(lean.at(vec2(0, 0))).xy), -1.1, 1.1))
