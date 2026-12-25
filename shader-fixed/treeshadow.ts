// The shadow each tree throws along the ground. The land is drawn once from a standing camera, so the shadows are
// baked once too, from the `pines` picture: one thrown to the left and one to the right, at their longest.
// Each frame `groundShade` picks the side away from the sun and shows as much of the length as the sun's height gives.
//   treeshade: x the long shadow thrown to the left, y to the right, each as nearness to the trunk; z and w the noon shadows
import { abs, buffer, clamp, length, max, min, mix, pow, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { ELEV, NIGHT, SUN } from './daylight'
import { pines } from './pines'
import { depthOf, relief } from './relief'
import { bakedView, MARGIN, MARGIN_Y } from './terrain'
import { MOON_FULL } from './weather'

/** Steps short enough that a thin birch trunk isn't stepped over, or its shadow is a row of dots. A loop runs 64 turns at most, so two are nested. */
const ROUNDS = 3
const STEPS = 32
/** The longest shadow and the noon one in tree heights, and how far the longest reaches across the screen, in screen heights. */
const LONGEST = 2.2
const SHORTEST = 0.9
const REACH = 0.24

/** How much of the tree at `uv` shades a spot at `depth`, when that spot needs the part of it `up` above its foot, give or take `slack`: more of it far from the trunk, where a shadow's edge blurs. */
const casts = (uv: vec2, up: number, slack: number, depth: number) => {
  const tree = vec4(pines.sample(uv))

  return tree.x * smoothstep(slack, 0, abs(tree.w / 4.5 - up)) * smoothstep(1, 0.4, abs(tree.y * 32 - depth))
}

export const treeshade: Buffer = buffer({ once: true, scale: 0.5, filter: 'linear' }, p => {
  const depth = depthOf(vec4(relief.sample(p.uv))) * bakedView(p.point).z
  let out = vec4(0)
  for (let j = 0; j < ROUNDS; j += 1) {
    for (let i = 0; i < STEPS; i += 1) {
      const far = (REACH * (j * STEPS + i + 0.5)) / (ROUNDS * STEPS)
      // A tree `far` to the side shades this spot with the part of it that stands far / LONGEST above its foot.
      // The shadow also falls a little toward the camera, so the foot sits higher on the screen than the spot.
      const up = far / LONGEST
      const off = vec2((far * size.y) / size.x / MARGIN, (up + 0.1 * far) / MARGIN_Y)
      const near = 1 - far / REACH
      // The noon shadow is the same walk, shorter and steeper.
      const low = vec2(off.x * (SHORTEST / 2), (far * 0.5 + 0.045 * far) / MARGIN_Y)
      out = vec4(max(out, vec4(
        casts(vec2(p.uv + off), up, 0.005 + 0.04 * far, depth) * near,
        casts(vec2(p.uv.x - off.x, p.uv.y + off.y), up, 0.005 + 0.04 * far, depth) * near,
        casts(vec2(p.uv + low), far * 0.5, 0.0055, depth),
        casts(vec2(p.uv.x - low.x, p.uv.y + low.y), far * 0.5, 0.0055, depth),
      )))
    }
  }

  return out
})

/** How low the sun is, 0 at noon and 1 at the horizon, and how much of the long shadow's length shows. */
const SUN_LOW = pow((clamp(length(vec2(SUN.xz)) / max(ELEV, 0.05), 0.8, LONGEST) - 0.8) / (LONGEST - 0.8), 1.5)
const SHOWN = mix(0.3, 1, SUN_LOW)
/** The sun rises on the right and throws the shadows left, then swings over and throws them right. */
const THROWN_LEFT = smoothstep(-0.08, 0.08, SUN.x)
const SUN_SHADE = smoothstep(-0.01, 0.05, ELEV) * (0.55 + 0.45 * smoothstep(0, 0.2, ELEV))
const MOON_SHADE = 0.35 * NIGHT * MOON_FULL * (2 - MOON_FULL)
/** The short shadow fades as the long one grows out of the trunk. The long one is dark at the trunk and thins out to its tip. */
const thrown = (long: number, short: number) => max(short * (1 - SUN_LOW), smoothstep(SHOWN, 0, 1 - long) * smoothstep(0, 0.3, SUN_LOW))

/** What the ground at `uv` keeps of its color under the trees' shadows, `sunny` where the sun reaches it: cooled to the blue of the sky that still lights it. */
export const groundShade = (uv: vec2, bright: number, sunny: number) => {
  const kept = vec4(treeshade.sample(uv))
  const side = vec2(mix(vec2(kept.yw), vec2(kept.xz), THROWN_LEFT))
  const byDay = thrown(side.x, side.y)
  // A tree in a peak's shadow throws none. The moon stands on the left and throws a faint one to the right.
  const dark = max(byDay * SUN_SHADE * sunny, smoothstep(0.96, 0.6, 1 - kept.y) * MOON_SHADE)

  return vec3(mix(vec3(1), mix(vec3(0.55, 0.58, 0.64), vec3(0.6, 0.65, 0.76), smoothstep(0.35, 0.85, bright)), min(dark, 0.8)))
}
