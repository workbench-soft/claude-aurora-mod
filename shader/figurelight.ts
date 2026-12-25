// Lights a figure or a tree by the hour, for both views: the sky, the sun over the line of light, the night's own light, then the haze and the fog.
import { exp, mix, pow, smoothstep, vec3 } from 'claude-code/shader'
import { ELEV, NIGHT, SUN_COLOR } from './daylight'

/** `own` is its color, `y` its height, `t` how far it stands, `fog` how much fog lies before it, `above` the sky overhead, `thick` how much the veil on the lower slopes hides far off. */
export const lightOn = (own: vec3, y: number, t: number, above: vec3, haze: vec3, tint: vec3, fog: number, thick: number) => {
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * 1.65 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  const col = vec3(own * (pow(above, vec3(2.2)) * 1.1 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  // The same air as the ground at its foot, by the rules of `landlight`: haze by distance, the veil on the lower slopes, the valley fog.
  const veil = thick * smoothstep(2.8, 0.9, y) * smoothstep(6, 16, t)

  return vec3(mix(mix(haze, pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)), exp(-0.04 * t) * (1 - veil)), tint, fog))
}
