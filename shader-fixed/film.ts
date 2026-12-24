// The film look, laid over the finished picture: the sun's glare, eased whites, lifted blacks,
// cool shadows, warm lights and dark corners. It turns a crisp render into a frame of film.
import { dot, max, min, mix, pow, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, ELEV, SUN, SUN_COLOR } from './daylight'

/** The finished color at `uv`, seen along `rd`, graded. `air` is the sky's color behind the pixel. */
export const grade = (col: vec3, uv: vec2, rd: vec3, air: vec3) => {
  // The sun's light spills over the frame around it, the land included.
  const toSun = max(dot(rd, SUN), 0)
  const glare = vec3(SUN_COLOR * smoothstep(-0.08, 0.03, ELEV) * (0.09 * pow(toSun, 5) + 0.05 * pow(toSun, 40)))
  let c = vec3(min(col, vec3(1)))
  c = vec3(c + glare * (1 - c))
  // The whites ease off like film, and the blacks lift a little toward the air's color.
  c = vec3(c / (1 + 0.12 * c * c))
  c = vec3(c + (min(air, vec3(1)) * 0.5 + vec3(0.012, 0.014, 0.022)) * 0.045 * (1 - c))
  // A touch less color, cool in the shadows and warm in the lights.
  const light = dot(c, vec3(0.3, 0.5, 0.2))
  c = vec3(mix(vec3(light), c, mix(0.95, 1, DAYLIGHT)) + mix(vec3(-0.004, 0.003, 0.012), vec3(0.014, 0.004, -0.012), smoothstep(0.1, 0.8, light)))
  // The corners fall off; the middle, where the chat sits, stays as it is.
  const v = vec2(uv - 0.5)

  return vec3(c * (1 - 0.26 * smoothstep(0.12, 0.55, dot(v, v))))
}
