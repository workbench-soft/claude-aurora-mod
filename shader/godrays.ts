// God rays: on about one day in three the sun sends broad shafts of light through the air, fanning out from where it stands.
// Both views share them. They turn and change slowly, warm at a low sun and white by midday.
import { dot, mix, normalize, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { ELEV, SUN, SUN_COLOR, T } from './daylight'
import { noise2 } from './noise'
import { RAYS } from './weather'

/** Two directions across the sun's own, to tell the shafts round it apart. */
const RAY_SIDE = vec3(normalize(vec3(-SUN.z, 0, SUN.x)))
const RAY_OVER = vec3(-RAY_SIDE.z * SUN.y, RAY_SIDE.z * SUN.x - RAY_SIDE.x * SUN.z, RAY_SIDE.x * SUN.y)
/** The shafts' light at its strongest. */
export const RAY_LIGHT = vec3(SUN_COLOR * RAYS * smoothstep(0, 0.1, ELEV) * 0.5)

/** How bright the shafts are along a line of sight, from 0 to 1. */
export const godRays = (rd: vec3) => {
  // The way from the sun to the pixel, as a spot on a circle: the noise there runs all the way round without a seam.
  const round = vec2(normalize(vec2(dot(rd, RAY_SIDE), dot(rd, RAY_OVER)) + vec2(0.0001)))
  const shaft = noise2(vec2(round * 4.5 + T * 0.03)) * 0.6 + noise2(vec2(round * 13 - T * 0.05)) * 0.4

  const toward = dot(rd, SUN)

  // They reach down to the land more than up, and melt together close to the sun.
  return mix(0.5, smoothstep(0.38, 0.72, shaft), smoothstep(0.998, 0.96, toward)) * smoothstep(-0.1, 0.9, toward) * mix(1, 0.3, smoothstep(-0.05, 0.3, rd.y - SUN.y))
}
