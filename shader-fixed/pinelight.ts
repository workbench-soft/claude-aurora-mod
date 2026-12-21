// Lights the pines by the hour and lays them over the scene, hazed and fogged by distance.
import { exp, max, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, NIGHT, SUN_COLOR } from './daylight'
import { fogAt } from './fog'
import { noise2, step01 } from './noise'
import { pines } from './pines'
import { AUTUMN_GOLD, SNOWLINE } from './seasons'
import { sunOn } from './shadows'
import { EYE, MARGIN_Y } from './terrain'
import { groundShade } from './treeshadow'

/** Lights the pines by the hour and lays them over the scene, hazed and fogged by distance. */
export const shadePines = (under: vec3, uv: vec2, rd: vec3, haze: vec3, tint: vec3, skyAbove: vec3, X: number, Y: number) => {
  const kept = vec4(pines.sample(uv))
  const tree = vec4(kept.x, 0, kept.z * 2, 0)
  const z = max(kept.y * 32, 7)
  const y = EYE.y + (rd.y / rd.z) * z
  const at = vec2((rd.x / rd.z) * z, z)
  let needle = vec3(mix(vec3(0.014, 0.044, 0.016), vec3(0.036, 0.088, 0.026), noise2(vec2(at * 2))))
  // Larches among the pines turn gold in autumn; snow dusts the branches in winter.
  needle = vec3(mix(needle, vec3(0.2, 0.11, 0.02), AUTUMN_GOLD * step01(noise2(vec2(at * 1.7 + vec2(5, 5))) - 0.55)) * tree.z)
  // The snow lies on the tree itself, in soft patches a branch wide, heavier on the side facing up.
  const dusted = smoothstep(1.4, 0.8, SNOWLINE) * 0.07 * smoothstep(0.4, 0.85, noise2(vec2(at.x * 5, y * 3.5))) * smoothstep(0.35, 0.9, tree.z)
  needle = vec3(mix(needle, vec3(0.92, 0.95, 1), dusted))
  // A tree stands in the light of its own foot, not of the slope seen behind it.
  const foot = vec2(uv.x, uv.y - kept.w / 4.5 / MARGIN_Y)
  const sunny = sunOn(foot)
  const lit = sunny * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * 1.2 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 0.84 + sun + vec3(0.5, 0.62, 0.9) * 0.16 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  // Mist between the trees: even the near ones sit in the air, the far ones melt into it.
  col = vec3(mix(col, vec3(haze * 0.8), 0.03 + 0.48 * (1 - exp(-0.032 * z))))
  col = vec3(mix(col, tint, fogAt(y, z, at)))

  return vec3(mix(under * groundShade(uv, under.g, sunny), col, tree.x))
}
