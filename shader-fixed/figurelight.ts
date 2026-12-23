// Lights the figures of `crowd` by the hour and lays them over the 2D view, hazed and fogged by distance, as the flight's
// `pinelight` lights its own: a boat runs from its dark hull to its pale sails, any other figure takes its paint (`paintOf`),
// and the windows glow from dusk to dawn.
import { clamp, exp, floor, min, mix, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { paintOf } from '../shader/figure'
import { ELEV, NIGHT, SUN_COLOR, TWILIGHT } from './daylight'
import { fogAt } from './fog'
import { figures } from './crowd'
import { EYE } from './terrain'

/** `at` is the point on the baked land's frame (`landUV`), `rd` the ray through it. */
export const shadeFigures = (under: vec3, at: vec2, rd: vec3, haze: vec3, tint: vec3, skyAbove: vec3) => {
  const drawn = vec4(figures.sample(at))
  if (drawn.w < 0.001) {
    return under
  }
  const z = drawn.x / drawn.w
  const shade = drawn.y / drawn.w
  const t = z / clamp(rd.z, 0.3, 1)
  const pos = vec3(EYE + rd * t)
  const slot = floor(drawn.z / drawn.w / 0.35 + 0.02)
  const paint = vec4(paintOf(shade))
  const figure = slot > 7.5 ? 1 : 0
  const own = vec3(mix(mix(vec3(0.11, 0.07, 0.045), vec3(0.93, 0.9, 0.83), clamp(shade, 0, 1)), paint.rgb, figure))
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, pos.y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * 1.65 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(own * (pow(skyAbove, vec3(2.2)) * 1.1 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  col = vec3(col + vec3(1, 0.62, 0.28) * 1.6 * smoothstep(0, 0.6, NIGHT + TWILIGHT * 0.5) * paint.w * figure)
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  const veil = 0.42 * smoothstep(2.8, 0.9, pos.y) * smoothstep(6, 16, t)
  const air = exp(-0.04 * t) * (1 - veil)
  col = vec3(mix(mix(haze, col, air), tint, fogAt(pos.y, t, pos.xz)))

  return vec3(mix(under, col, min(drawn.w, 1)))
}
