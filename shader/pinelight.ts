// Lights the trees and the boats by the hour and lays them over the scene, hazed and fogged by distance.
import { clamp, dot, exp, floor, fract, length, min, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, NIGHT, SUN, SUN_COLOR } from './daylight'
import { EYE } from './flight'
import { banks, fogAt } from './fog'
import { noise2 } from './noise'
import { pines } from './pines'
import { rockmap, roughly } from './rock'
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
  const t = (z * length(ray)) / 1.5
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
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 1.1 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  // The same air as the ground at its foot, by the rules of `landlight`: haze by distance, the veil on the lower slopes, the valley fog.
  const veil = 0.42 * smoothstep(2.8, 0.9, pos.y) * smoothstep(6, 16, t)
  const fog = fogAt(pos.y, t, banks.sample(uv).x)
  const air = exp(-0.04 * t) * (1 - veil)
  const clear = air * (1 - fog)
  col = vec3(mix(mix(haze, col, air), tint, fog))
  // In thick air a tree stays a little darker than the slope behind it: a soft silhouette, gone by the far end of the forest.
  col = vec3(mix(col, min(col, under * 0.86), smoothstep(0.5, 0.2, clear) * smoothstep(30, 16, t) * (1 - snowy)))
  // A shadow has no leaf shade: there the ground keeps its own color, cooled to the blue of the sky that still lights it.
  // It shows only where the ground faces the light, and fades with the air in front of it like the tree that casts it.
  const faces = dot(roughly(vec4(rockmap.sample(uv))), SHADOW_LIGHT)
  const cool = vec3(mix(vec3(0.52, 0.56, 0.66), vec3(0.4, 0.5, 0.74), smoothstep(0.35, 0.85, under.g)))
  col = vec3(mix(col, under * mix(vec3(1), cool, smoothstep(0, 0.2, faces) * clear), 1 - smoothstep(0, 0.12, shade)))

  // A far tree lets some of its slope show through, so it is a soft tone on the land.
  return vec3(mix(under, col, min(drawn.w, 1) * (1 - 0.15 * smoothstep(8, 24, t))))
}
