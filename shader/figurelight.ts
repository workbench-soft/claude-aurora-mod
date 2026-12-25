// Lights a figure or a tree by the hour, for both views: the sun over the line of light, the sky, the night's own light, then the haze and the fog.
import { dot, exp, max, mix, pow, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { ELEV, NIGHT, SUN, SUN_COLOR } from './daylight'

/** How much of the sun reaches height `y`: a low one lights only the heights, and the line of light climbs down as it rises. */
export const litAt = (y: number) => {
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))

  return smoothstep(line, line + 0.9, y) * smoothstep(-0.035, 0.01, ELEV) * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV))
}
/** The veil of mist on the range's lower slopes, by height and distance. */
export const veilAt = (y: number, t: number) => smoothstep(2.8, 0.9, y) * smoothstep(6, 16, t)
/** How much of the sun and of the sky a spot that faces `n` takes. The sun's part is warm and the sky's cool, so a lit side and a shaded one differ in color too. */
export const caught = (n: vec3) => vec2(3.1 * max(dot(n, SUN), 0) + 0.1, 0.78 + 0.42 * n.y)
/** `own` is its color, `share` how much of the sun and the sky it takes, `y` its height, `t` how far it stands, `fog` how much fog lies before it,
 * `above` the sky overhead, `thick` how much the veil on the lower slopes hides far off. */
export const lightOn = (own: vec3, share: vec2, y: number, t: number, above: vec3, haze: vec3, tint: vec3, fog: number, thick: number) => {
  const sun = vec3(SUN_COLOR * share.x * litAt(y))
  const col = vec3(own * (sun + (pow(above, vec3(2.2)) * 1.1 + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT) * share.y))
  // The same air as the ground at its foot, by the rules of `landlight`: haze by distance, the veil on the lower slopes, the valley fog.
  const veil = thick * veilAt(y, t)

  return vec3(mix(mix(haze, pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)), exp(-0.04 * t) * (1 - veil)), tint, fog))
}
