// Lights the trees, the boats and the other figures by the hour and lays them over the scene, hazed and fogged by distance.
import { clamp, dot, exp, floor, fract, length, min, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, MOON, NIGHT, SUN, SUN_COLOR, TWILIGHT } from './daylight'
import { paintOf } from './figure'
import { EYE } from './flight'
import { banks, fogAt } from './fog'
import { noise2 } from './noise'
import { pines } from './pines'
import { rockmap, roughly } from './rock'
import { AUTUMN_GOLD, COLD, GREEN } from './seasons'

/** What lights the trees: the sun by day, the moon once the sun is down. */
const SHADOW_LIGHT = vec3(ELEV < -0.02 ? MOON : SUN)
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
  // The card packs the tree's kind as a slot, in the order of `treekind`: 0 spruce, 1 pine, 2 broadleaf, 3 larch, 4 birch, 5 the tuft at a foot, 6 snag, 7 a boat, 8 any other figure (`figure`).
  const packed = drawn.z / drawn.w
  const slot = floor(packed / 0.35 + 0.02)
  const grain = noise2(vec2(pos.xz * 2))
  const own = fract(grain * 5.3)
  const twig = vec3(mix(vec3(0.07, 0.055, 0.045), vec3(0.085, 0.075, 0.068), slot > 4.5 ? 1 : 0))
  const conifer = vec3(slot < 0.5 ? mix(vec3(0.016, 0.034, 0.012), vec3(0.038, 0.062, 0.018), grain) : mix(vec3(0.024, 0.042, 0.014), vec3(0.052, 0.074, 0.024), grain))
  // Larch and birch turn gold in autumn, the broadleaf orange and red; all three are grey twigs in winter.
  const green = vec3(slot < 2.5 ? mix(vec3(0.022, 0.058, 0.014), vec3(0.06, 0.105, 0.028), own) : slot < 3.5 ? mix(vec3(0.03, 0.065, 0.018), vec3(0.075, 0.115, 0.035), grain) : mix(vec3(0.05, 0.1, 0.022), vec3(0.1, 0.16, 0.04), own))
  const turned = vec3(slot < 2.5 ? mix(vec3(0.36, 0.09, 0.02), vec3(0.42, 0.21, 0.03), own) : slot < 3.5 ? vec3(0.26, 0.15, 0.025) * (0.7 + 0.6 * grain) : vec3(0.42, 0.3, 0.03) * (0.7 + 0.6 * own))
  let needle = vec3(slot < 1.5 ? conifer : mix(mix(green, turned, AUTUMN_GOLD), twig, slot > 4.5 ? 1 : COLD))
  // The tuft at a tree's foot: grass by the season.
  needle = vec3(mix(needle, mix(mix(vec3(0.075, 0.06, 0.04), vec3(0.045, 0.085, 0.024), GREEN), vec3(0.17, 0.115, 0.035), AUTUMN_GOLD), slot > 4.5 && slot < 5.5 ? 1 : 0))
  needle = vec3(mix(needle * ((shade > 1.4 ? 0.9 : shade)), vec3(0.92, 0.95, 1), snowy))
  // A boat is the last slot: its shade runs from the dark hull to the pale sails.
  needle = vec3(mix(needle, mix(vec3(0.11, 0.07, 0.045), vec3(0.93, 0.9, 0.83), shade), slot > 6.5 ? 1 : 0))
  // Any other figure packs one of twelve materials in its shade; its windows glow from dusk to dawn.
  const figure = slot > 7.5 ? 1 : 0
  const paint = vec4(paintOf(shade))
  needle = vec3(mix(needle, paint.rgb, figure))
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, pos.y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * 1.65 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 1.1 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  col = vec3(col + vec3(1, 0.62, 0.28) * 1.6 * smoothstep(0, 0.6, NIGHT + TWILIGHT * 0.5) * paint.w * figure)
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
