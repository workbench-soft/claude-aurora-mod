// The shadow a tree throws on the ground. It is drawn in the tree's own card, which `pines` stretches to hold it,
// so it costs no pass of its own: it lies down the slope, away from the sun, long at dawn and short at noon.
import { abs, dot, exp, floor, length, max, min, mix, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { COLD } from './seasons'
import { WATER } from './terrain'

const FLAT = length(vec2(SUN.xz))
const AWAY = vec2(vec2(SUN.xz) * (-1 / max(FLAT, 0.001)))
/** Which way a shadow falls, across the view and into it, and how many tree heights long it is. */
export const SHADOW_WAY = vec2(dot(AWAY, vec2(RIGHT.xz)), dot(AWAY, vec2(AHEAD.xz)))
export const SHADOW_RUN = min(FLAT / max(ELEV, 0.05), 2.2)
const SUNLIT = smoothstep(-0.01, 0.06, ELEV) * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV))
const SHADE_LINE = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))

/** How dark the ground is at this spot of the card. `found` is the land behind it, `high` how far up the screen the spot is. */
export const shadowOf = (a4: vec4, b4: vec4, found: vec4, high: number) => {
  const tall = a4.z
  const z = a4.w
  const kind = floor(b4.w / 5000 + 0.1)
  const birch = kind > 2.5 && kind < 3.5 ? 1 : 0
  const broad = kind > 3.5 && kind < 4.5 ? 1 : 0
  const pads = kind > 0.5 && kind < 1.5 ? 1 : birch + broad
  const bare = kind > 4.5 ? 1 : 0
  // This spot's place on the ground around the foot of the tree: b4.y is the slope across the view, b4.z the rise into it.
  const deep = (a4.y * tall - b4.y * a4.x) / b4.z
  const along = (a4.x * SHADOW_WAY.x + deep * SHADOW_WAY.y) / (tall * SHADOW_RUN)
  const across = abs(a4.x * SHADOW_WAY.y - deep * SHADOW_WAY.x)
  const wide = tall * mix(0.02, 0.2 + 0.1 * broad - 0.06 * birch, smoothstep(0.04, 0.3, along) * mix(1 - along, 1 - along * along, pads))
  const blur = ((2.5 * z) / (1.5 * size.y)) * (0.5 + 0.5 / b4.z) + 0.05 * tall * along
  const shape = smoothstep(wide + blur, wide - blur, across) * smoothstep(-0.03, 0, along) * smoothstep(1, 0.9, along)
  // It lies only on sunlit ground at the depth it reaches, and stays off the water.
  const height = EYE.y + ((high - HORIZON) * found.x) / 1.5
  const ground = (found.y > 0.5 ? 1 : 0) * smoothstep(0.25, 0.1, abs(found.x - z - deep)) * smoothstep(WATER, WATER + 0.03, height)

  return shape * ground * 0.5 * SUNLIT * smoothstep(SHADE_LINE, SHADE_LINE + 0.9, height) * mix(1, 0.45, bare) * exp(-0.05 * z)
}
