// Lights the trees by the hour and lays them over the scene, hazed and fogged by distance. Each kind takes the flight's colours (`needleOf`).
import { exp, floor, max, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { DAYLIGHT, ELEV, NIGHT, SUN_COLOR } from './daylight'
import { fogAt } from './fog'
import { needleOf } from '../shader/needles'
import { noise2 } from '../shader/noise'
import { pines } from './pines'
import { COLD } from './seasons'
import { sunOn } from './shadows'
import { EYE, MARGIN_Y } from './terrain'
import { groundShade } from './treeshadow'

/** Lights the pines by the hour and lays them over the scene, hazed and fogged by distance. */
export const shadePines = (under: vec3, uv: vec2, rd: vec3, haze: vec3, tint: vec3, skyAbove: vec3, X: number, Y: number) => {
  const kept = vec4(pines.sample(uv))
  // `pines` packs twice the kind's slot plus the shade, 1.9 for a birch's white bark.
  const slot = floor(kept.z / 2 + 0.01)
  const packed = kept.z - 2 * slot
  const shade = packed > 1.6 ? 4.6 : packed
  const z = max(kept.y * 32, 7)
  // How far along the ray the tree stands.
  const t = z / rd.z
  const y = EYE.y + rd.y * t
  const at = vec2(rd.x * t, z)
  // The flight's colours: each kind by the season, larch and birch gold in autumn, the broadleaf orange and red.
  let needle = vec3(needleOf(slot, shade, noise2(vec2(at * 2))))
  // In the cold, snow lies on the boughs in soft patches, and a larch, a birch and a broadleaf stand white with hoarfrost.
  const dusted = COLD * max(0.4 * smoothstep(0.4, 0.85, noise2(vec2(at.x * 5, y * 3.5))) * smoothstep(0.35, 0.9, shade), slot > 1.5 && slot < 4.5 ? 0.6 : 0)
  needle = vec3(mix(needle, vec3(0.92, 0.95, 1), dusted))
  // A tree stands in the light of its own foot, not of the slope seen behind it.
  const foot = vec2(uv.x, uv.y - kept.w / 4.5 / MARGIN_Y)
  const sunny = sunOn(foot)
  const lit = sunny * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * 1.65 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 1.1 + sun + vec3(0.5, 0.62, 0.9) * 0.16 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -mix(1.5, 1.25, DAYLIGHT)))), vec3(0.4545)))
  // The same air as the ground at its foot, by the rules of `landlight`: haze by distance, the veil on the lower slopes, the valley fog.
  col = vec3(mix(haze, col, exp(-mix(0.04, 0.03, DAYLIGHT) * t) * (1 - mix(0.42, 0.3, DAYLIGHT) * smoothstep(2.8, 0.9, y) * smoothstep(6, 16, t))))
  col = vec3(mix(col, tint, fogAt(y, t, at)))

  return vec3(mix(under * groundShade(uv, under.g, sunny), col, kept.x))
}
