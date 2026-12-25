// Three small sailing boats that tack round the lake, each on its own loop and at its own pace, rocking on the swell. They are laid up in winter.
// The fishing boats are placed in `cast` and `roster`.
import { cos, sin, vec2, vec3, vec4 } from 'claude-code/shader'
import { T } from './daylight'
import { WATER } from './terrain'

/** Where boat `i` is on the lake and which way it sails: each loops round its own ellipse, the last one the other way about. */
export const sail = (i: number) => {
  const way = i > 1.5 ? -1 : 1
  const turn = way * T * (0.03 + 0.008 * i) + i * 2.15
  const r = vec2(1.5 - 0.3 * i, 0.8 - 0.15 * i)
  const at = vec3(-2.6 + 0.25 * i + r.x * cos(turn), WATER + 0.002 * sin(T * 1.7 + i * 2), 8.85 + r.y * sin(turn))

  return vec4(at, turn)
}
/** Its heading on the water, from the turn `sail` gave. */
export const sailing = (i: number, turn: number) => vec2(vec2(-(1.5 - 0.3 * i) * sin(turn), (0.8 - 0.15 * i) * cos(turn)) * (i > 1.5 ? -1 : 1))
