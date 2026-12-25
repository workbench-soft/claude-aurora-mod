// The lake the river widens into: ripples drawn out along the flow, the sky and the far shore
// mirrored in them, the glitter of the sun and the moon, and ice in winter.
import { abs, dot, exp, max, mix, normalize, pow, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { OVERHEAD } from './flight'
import { ELEV, MOON, NIGHT, SUN, SUN_COLOR, T } from './daylight'
import { noise1, noised } from './noise'
import { COLD } from './seasons'

/** The light on a patch at a height that faces the sun by `facing`: the sun once it has climbed down to it, the sky and the moon. */
export const lightAt = (height: number, facing: number) => {
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, height) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * facing * lit * 3.4 * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))

  return vec3(sun + pow(OVERHEAD, vec3(2.2)) * 1.2 + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT)
}

/** A lit color as the screen shows it. */
export const toned = (lit: vec3) => vec3(pow(vec3(1 - exp(vec3(lit * -1.5))), vec3(0.45)))

/** The water at a point `far` away along the ray `rd`. `depth` is 0 at the shore and 1 out on the lake, `across` the place across the view. */
export const lakeAt = (pos: vec3, far: number, rd: vec3, haze: vec3, depth: number, across: number) => {
  const flow = T * 0.12
  let waves = vec2(0)
  for (let i = 0; i < 2; i += 1) {
    const q = i < 1 ? vec2(pos.x * 5 - flow * 2 + 3, pos.z * 11 + 3) : vec2(pos.x * 13 - flow * 3.5 + 7, pos.z * 23 + 7)
    waves = vec2(waves + noised(q).yz * (i < 1 ? 0.035 : 0.02))
  }
  const ripple = vec2(waves * (1 - 0.6 * smoothstep(4, 16, far)))
  const n = vec3(normalize(vec3(ripple.x, 1, ripple.y)))
  const back = vec3(rd - n * (2 * dot(rd, n)))
  const up = vec3(back.x, abs(back.y), back.z)
  // Seen from low down the water mirrors; looked down into, it shows its depth.
  const mirrors = 0.03 + 0.97 * pow(1 - max(-dot(rd, n), 0), 5)
  const day = smoothstep(-0.1, 0.15, ELEV)
  // Low in the mirror stands the land across the water: forest at its foot, rock above, under a ragged skyline.
  const line = vec2(noise1(vec2(across * 2.3 + 4, across * 7 + 1)))
  const ridge = 0.06 + 0.13 * line.x + 0.04 * line.y
  const slope = vec3(mix(vec3(0.04, 0.07, 0.045), vec3(0.17, 0.17, 0.18), smoothstep(0.35, 0.8, up.y / ridge)))
  const shore = vec3(mix(slope, haze, 0.3) * (0.12 + 0.88 * day))
  const glitter = vec3(SUN_COLOR * 2 * pow(max(dot(up, SUN), 0), 600) * smoothstep(-0.02, 0.05, ELEV))
  const moonlit = vec3(vec3(0.62, 0.7, 0.92) * pow(max(dot(up, MOON), 0), 400) * NIGHT)
  const mirror = vec3(mix(skyColor(up), shore, 0.92 * smoothstep(ridge + 0.025, ridge - 0.025, up.y)) + glitter + moonlit)
  const deep = vec3(mix(vec3(0.05, 0.11, 0.1), vec3(0.012, 0.035, 0.045), depth) * (0.08 + 0.92 * day))
  // In winter it freezes over: pale ice that still mirrors a little.
  const ice = vec3(toned(vec3(vec3(0.6, 0.7, 0.8) * lightAt(pos.y, max(SUN.y, 0)))))

  return vec3(mix(mix(deep, mirror, mirrors), mix(ice, mirror, 0.2), COLD * 0.9))
}
