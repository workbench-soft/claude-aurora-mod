// The shadow a tree throws on the ground. It is drawn in the tree's own card, which `pines` stretches to hold it,
// so it costs no pass of its own: it lies down the slope, away from the light, long with a low sun and short at noon.
// The tree's outline is laid down there: along the shadow is up the tree, across it is out from the trunk.
import { abs, clamp, dot, exp, floor, fract, length, max, mix, pow, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, MOON, NIGHT, SUN } from './daylight'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { WATER } from './terrain'
import { MOON_FULL } from './weather'

/** What throws the shadow: the sun by day, the moon once the sun is down. */
export const SHADOW_LIGHT = vec3(ELEV < -0.02 ? MOON : SUN)
const FLAT = length(vec2(SHADOW_LIGHT.xz))
const AWAY = vec2(vec2(SHADOW_LIGHT.xz) * (-1 / max(FLAT, 0.001)))
/** Which way a shadow falls, across the view and into it, and how many tree heights long it is. */
export const SHADOW_WAY = vec2(dot(AWAY, vec2(RIGHT.xz)), dot(AWAY, vec2(AHEAD.xz)))
export const SHADOW_RUN = clamp(FLAT / max(SHADOW_LIGHT.y, 0.05), 0.8, 2.4)
// The sun throws it where its light reaches the ground. A low sun throws a faint one below that line, the moon a faint one by its phase.
const SHADE_LINE = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
const SUN_SHADE = smoothstep(-0.01, 0.05, ELEV) * (0.55 + 0.45 * smoothstep(0, 0.2, ELEV))
const LOW_SHADE = 0.45 * smoothstep(-0.02, 0.01, ELEV)
const MOON_SHADE = 0.4 * NIGHT * MOON_FULL * (2 - MOON_FULL)

/** How dark the ground is at this spot of the card. `found` is the land behind it, `high` how far up the screen the spot is. */
export const shadowOf = (a4: vec4, b4: vec4, found: vec4, high: number) => {
  const tall = a4.z
  const z = a4.w
  const kind = floor(b4.w / 12000 + 0.1)
  const birch = kind > 2.5 && kind < 3.5 ? 1 : 0
  const broad = kind > 3.5 && kind < 4.5 ? 1 : 0
  const pads = kind > 0.5 && kind < 1.5 ? 1 : birch + broad
  const airy = (kind > 1.5 && kind < 2.5) || kind > 4.5 ? 1 : 0
  const bare = kind > 4.5 ? 1 : 0
  // This spot's place on the ground around the foot of the tree: b4.y is the slope across the view, b4.z the rise into it.
  const deep = (a4.y * tall - b4.y * a4.x) / b4.z
  const along = (a4.x * SHADOW_WAY.x + deep * SHADOW_WAY.y) / (tall * SHADOW_RUN)
  const across = abs(a4.x * SHADOW_WAY.y - deep * SHADOW_WAY.x)
  const cone = (0.2 + 0.05 * airy) * pow(clamp(1 - along, 0, 1), 0.9) * (0.84 + 0.16 * pow(1 - fract(along * (6 + 6 * b4.x)), 1.5)) * smoothstep(0, 0.05, along)
  const round = (along - 0.56) / 0.44
  const ball = (0.25 + 0.11 * broad - 0.08 * birch) * sqrt(clamp(1 - round * round, 0, 1))
  const wide = tall * (mix(cone, ball, pads) + 0.014)
  // One pixel covers more ground across the shadow the flatter the ground lies to the eye. The far end is soft.
  const blur = (z / (1.5 * size.y)) * (abs(SHADOW_WAY.y) + abs(SHADOW_WAY.x) / b4.z) + tall * (0.045 * along + 0.03 * pads)
  const shape = smoothstep(wide + blur, wide - blur, across) * smoothstep(-0.03, 0, along) * smoothstep(1, 0.82, along)
  // It lies only on the ground at the depth it reaches, and stays off the water.
  const height = EYE.y + ((high - HORIZON) * found.x) / 1.5
  const ground = smoothstep(0.3, 0.7, found.y) * smoothstep(0.25, 0.1, abs(found.x - z - deep)) * smoothstep(WATER, WATER + 0.03, height)
  const power = ELEV < -0.02 ? MOON_SHADE : max(SUN_SHADE * smoothstep(SHADE_LINE, SHADE_LINE + 0.9, height), LOW_SHADE)

  return shape * ground * power * mix(1 - 0.2 * pads, 0.45, bare) * exp(-0.025 * z)
}
