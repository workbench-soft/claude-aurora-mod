// Draws everyone in `cast` onto the finished picture, each painted by `sketch` on its card from `placed`: the buildings' shadows on
// the ground first, then one upright card each, turned to show the figure's side, mirrored to face the way it goes and narrower
// as it goes toward the camera or away. A ridge or a tree nearer than the figure hides it. Painted straight onto the picture,
// the figures are as sharp as it is, and their colors blend as colors.
import { length, max, min, normalize, shapes, size, smoothstep, vec3, vec4 } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { FADE_IN, HORIZON } from './drift'
import { caught, lightOn } from './figurelight'
import { EYE, lens, OVERHEAD } from './flight'
import { banks, fogAt, fogTint } from './fog'
import { land } from './land'
import { pines } from './pines'
import { placed, PLACED } from './placed'
import { sketch } from './sketch'

export const crowd = shapes(
  { count: 4, instances: PLACED, cover: 0.17, draw: 'strip', blend: 'over' },
  (vertex, instance) => {
    const who = placed(vertex, instance)

    return {
      at: vec4((who.rel.x * 3 * size.y) / size.x, (who.rel.y * 1.5 - (0.5 - HORIZON) * who.rel.z) * 2, 0, who.rel.z),
      a: vec4(who.a),
      b: vec4(who.b),
      hide: who.hide,
    }
  },
  spot => {
    const wood = vec4(pines.sample(spot.uv))
    const ray = vec3(lens(spot.point))
    const fig = sketch(spot, vec4(land.sample(spot.uv, 0)), ray)
    const cover = fig.cover * (1 - min(wood.w, 1) * smoothstep(0, 0.1, spot.a.z - wood.x / max(wood.w, 0.001))) * FADE_IN
    if (cover < 0.004) {
      return vec4(0)
    }
    if (fig.lying > 0.5) {
      return vec4(vec4(0.03, 0.045, 0.075, 1) * cover)
    }
    const haze = skyColor(vec3(normalize(ray)))
    const t = (spot.a.z * length(ray)) / 1.5
    const y = EYE.y + (ray.y * spot.a.z) / 1.5
    const col = lightOn(fig.own, caught(fig.facing), y, t * 0.8, vec3(OVERHEAD), haze, fogTint(haze), 0.6 * fogAt(y, t, banks.sample(spot.uv).x), 0.1)

    return vec4(vec4(col, 1) * cover)
  },
)
