// Two more kinds of cloud: cirrus, thin streaks high in the sky, and lens clouds,
// smooth caps stacked on a summit like the roofs of a pagoda, on some days.
import { mix, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, T, TWILIGHT } from './daylight'
import { fbm2, noise1 } from './noise'
import { CIRRUS, FIRE, LENS } from './weather'

/** The light on a cloud by the hour: white by day, fire at dawn and dusk, dim blue at night. */
export const LIGHT = vec3(vec3(1) * DAYLIGHT + vec3(0.95, 0.5, 0.33) * TWILIGHT * 1.2 * FIRE + vec3(0.03, 0.04, 0.08) * NIGHT)

/** Cirrus: long thin streaks, all combed one way by the high wind. */
export const cirrus = (rd: vec3, under: vec4) => {
  if (rd.y < 0.02) {
    return under
  }
  const at = vec2(rd.xz / (rd.y + 0.15))
  const along = vec2(at.x * 0.8 + at.y * 0.6, at.y * 0.8 - at.x * 0.6)
  let streak = 0
  for (let k = 0; k < 2; k += 1) {
    const at = k < 1 ? vec2(along.x * 0.35 + T * 0.002, along.y * 2.6) : vec2(along.x * 1.2, along.y * 7)
    streak += fbm2(at) * (k < 1 ? 0.7 : 0.3)
  }
  const cover = smoothstep(0.78 - 0.3 * CIRRUS, 1 - 0.3 * CIRRUS, streak) * smoothstep(0.02, 0.25, rd.y)

  return vec4(mix(under, vec4(LIGHT, 1), cover * 0.5))
}
