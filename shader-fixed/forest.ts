// Where the forest grows on the land and the texture of its canopy from afar.
// The pines themselves stand in `pines`.
import { mix, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { AUTUMN_GOLD, GREEN, SNOWLINE } from './seasons'
import { fbm2, noise2 } from '../shader/noise'

/** Pines cover the lower, gentler slopes in clumps, thinning out toward the treeline. */
export const forestCover = (xz: vec2, height: number, up: number) => {
  const clump = fbm2(vec2(xz * 0.9))

  return smoothstep(1.8, 1.25, height + 0.6 * (clump - 0.5)) * smoothstep(0.55, 0.72, up) * smoothstep(0.25, 0.45, clump + 0.3)
}

/** The canopy seen from afar: crowns and the gaps between them, 1 on a lit crown. */
export const canopy = (xz: vec2) => smoothstep(0.3, 0.75, noise2(vec2(xz * 28)) * 0.55 + noise2(vec2(xz * 75)) * 0.45)

/** The land's color with the forest floor laid in: earth and grass on gentle ground up to the treeline, gold in autumn, snow in the cold. `up` is how level the ground lies, `grain` its fine noise. */
export const forestFloor = (albedo: vec3, height: number, up: number, grain: number) => {
  const cover = smoothstep(2.05, 1.5, height + 0.5 * (grain - 0.5)) * smoothstep(0.42, 0.66, up + 0.2 * (grain - 0.5))
  const grass = vec3(mix(mix(vec3(0.075, 0.06, 0.04), vec3(0.045, 0.085, 0.024), GREEN), vec3(0.17, 0.115, 0.035), AUTUMN_GOLD) * (0.55 + 0.9 * grain))
  const turf = vec3(mix(vec3(0.065, 0.05, 0.036), grass, smoothstep(0.2, 0.55, grain + 0.3 * up)))

  return vec3(mix(mix(albedo, turf, cover), vec3(0.92, 0.95, 1), cover * smoothstep(1.4, 0.8, SNOWLINE) * 0.9))
}
