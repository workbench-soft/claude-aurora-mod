// Lights the trees and the boats by the hour and lays them over the scene, hazed and fogged by distance.
import { clamp, dot, exp, floor, fract, min, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { lie } from './atlas'
import { ELEV, NIGHT, SUN, SUN_COLOR } from './daylight'
import { EYE } from './flight'
import { banks, fogAt } from './fog'
import { lay } from './land'
import { noise2 } from './noise'
import { pines } from './pines'
import { AUTUMN_GOLD, COLD, GREEN } from './seasons'
import { SHADOW_LIGHT } from './treeshadow'

/** `ray` is the lens ray through the pixel, 1.5 long forward. */
export const shadePines = (under: vec3, uv: vec2, ray: vec3, haze: vec3, tint: vec3, skyAbove: vec3) => {
  const drawn = vec4(pines.sample(uv))
  if (drawn.w < 0.001) {
    return under
  }
  const z = drawn.x / drawn.w
  const shade = drawn.y / drawn.w
  const pos = vec3(EYE + ray * (z / 1.5))
  const snowy = shade > 1.4 ? clamp((shade - 0.9) / 7.1, 0, 1) : 0
  // The card packs the tree's kind above its side: 0 spruce, 1 pine, 2 larch, 3 birch, 4 broadleaf, 5 snag, 6 a boat, 7 the tuft at a foot.
  const packed = drawn.z / drawn.w
  const kind = floor(packed / 0.35 + 0.02)
  const side = clamp((packed - kind * 0.35) / 0.3, 0, 1) * 2 - 1
  const grain = noise2(vec2(pos.xz * 2))
  const own = fract(grain * 5.3)
  const twig = vec3(mix(vec3(0.07, 0.055, 0.045), vec3(0.085, 0.075, 0.068), kind > 4.5 ? 1 : 0))
  const conifer = vec3(kind < 0.5 ? mix(vec3(0.016, 0.034, 0.012), vec3(0.038, 0.062, 0.018), grain) : mix(vec3(0.024, 0.042, 0.014), vec3(0.052, 0.074, 0.024), grain))
  // Larch and birch turn gold in autumn, the broadleaf orange and red; all three are grey twigs in winter.
  const green = vec3(kind < 2.5 ? mix(vec3(0.03, 0.065, 0.018), vec3(0.075, 0.115, 0.035), grain) : kind < 3.5 ? mix(vec3(0.05, 0.1, 0.022), vec3(0.1, 0.16, 0.04), own) : mix(vec3(0.022, 0.058, 0.014), vec3(0.06, 0.105, 0.028), own))
  const turned = vec3(kind < 2.5 ? vec3(0.26, 0.15, 0.025) * (0.7 + 0.6 * grain) : kind < 3.5 ? vec3(0.42, 0.3, 0.03) * (0.7 + 0.6 * own) : mix(vec3(0.36, 0.09, 0.02), vec3(0.42, 0.21, 0.03), own))
  let needle = vec3(kind < 1.5 ? conifer : mix(mix(green, turned, AUTUMN_GOLD), twig, kind > 4.5 ? 1 : COLD))
  // The tuft at a tree's foot is the seventh kind: grass by the season.
  needle = vec3(mix(needle, mix(mix(vec3(0.075, 0.06, 0.04), vec3(0.045, 0.085, 0.024), GREEN), vec3(0.17, 0.115, 0.035), AUTUMN_GOLD), kind > 6.5 ? 1 : 0))
  needle = vec3(mix(needle * ((shade > 1.4 ? 0.9 : shade)), vec3(0.92, 0.95, 1), snowy))
  // A boat is the last kind: its shade runs from the dark hull to the pale sails.
  needle = vec3(mix(needle, mix(vec3(0.11, 0.07, 0.045), vec3(0.93, 0.9, 0.83), shade), kind > 5.5 && kind < 6.5 ? 1 : 0))
  const facing = clamp(0.3 + (0.7 * side) * (SUN.x > 0 ? 1 : -1), 0, 1) * (0.8 + 0.2 * side * side)
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, pos.y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * facing * 3 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 0.84 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  // Mist between the trees: even the near ones sit in the air, the far ones melt into it.
  col = vec3(mix(col, vec3(haze * 0.8), 0.08 + 0.92 * (1 - exp(-0.03 * z))))
  col = vec3(mix(col, tint, fogAt(pos.y, z, banks.sample(uv).x)))
  // A shadow has no leaf shade: there the ground keeps its own color, cooled to the blue of the sky that still lights it.
  // It shows only where the ground faces the light: a slope turned away is in shade already.
  const faces = dot(vec3(vec4(lie(vec4(lay.sample(uv)))).xyz), SHADOW_LIGHT)
  const cool = vec3(mix(vec3(0.52, 0.56, 0.66), vec3(0.4, 0.5, 0.74), smoothstep(0.35, 0.85, under.g)))
  col = vec3(mix(col, under * mix(vec3(1), cool, smoothstep(0, 0.2, faces)), 1 - smoothstep(0, 0.12, shade)))

  return vec3(mix(under, col, min(drawn.w, 1)))
}
