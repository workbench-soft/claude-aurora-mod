// Lights the trees by the hour and lays them over the scene, hazed and fogged by distance.
import { clamp, exp, floor, length, min, mix, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { lightOn } from './figurelight'
import { EYE } from './flight'
import { banks, fogAt } from './fog'
import { needleOf } from './needles'
import { noise2 } from './noise'
import { pines } from './pines'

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
  // The card packs the tree's kind as a slot, in the order of `treekind`: 0 spruce, 1 pine, 2 broadleaf, 3 larch, 4 birch, 5 the tuft at a foot, 6 snag.
  const needle = needleOf(floor(drawn.z / drawn.w / 0.35 + 0.02), shade, noise2(vec2(pos.xz * 2)))
  const fog = fogAt(pos.y, t, banks.sample(uv).x)
  let col = vec3(lightOn(needle, pos.y, t, skyAbove, haze, tint, fog, 0.42))
  const clear = exp(-0.04 * t) * (1 - 0.42 * smoothstep(2.8, 0.9, pos.y) * smoothstep(6, 16, t)) * (1 - fog)
  // In thick air a tree stays a little darker than the slope behind it: a soft silhouette, gone by the far end of the forest.
  col = vec3(mix(col, min(col, under * 0.86), smoothstep(0.5, 0.2, clear) * smoothstep(30, 16, t) * (1 - snowy)))
  // A far tree lets some of its slope show through, so it is a soft tone on the land.
  return vec3(mix(under, col, min(drawn.w, 1) * (1 - 0.15 * smoothstep(8, 24, t))))
}
