// Where the forest grows on the land and the texture of its canopy from afar.
// The pines themselves stand in `pines`.
// The trees are planted by `stand`, and `forestFloor` lays earth and grass on the ground where they stand.
import { abs, length, max, mix, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { fbm2, noise2, step01 } from './noise'
import { AUTUMN_GOLD, COLD, GREEN } from './seasons'
import { ground, WATER } from './terrain'

/** Pines cover the lower, gentler slopes in clumps, thinning out toward the treeline. */
export const forestCover = (xz: vec2, height: number, up: number) => {
  const clump = fbm2(vec2(xz * 0.9))

  return smoothstep(1.8, 1.25, height + 0.6 * (clump - 0.5)) * smoothstep(0.55, 0.72, up) * smoothstep(0.25, 0.45, clump + 0.3)
}

/** The canopy seen from afar: crowns and the gaps between them, 1 on a lit crown. */
export const canopy = (xz: vec2) => smoothstep(0.3, 0.75, noise2(vec2(xz * 28)) * 0.55 + noise2(vec2(xz * 75)) * 0.45)

/** The height where the trees end, ragged from place to place. */
export const treelineAt = (at: vec2) => 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
/** How well a tree grows at a spot: under the treeline, in clumps, in the ring round home, off the valley's village, above the water, on ground that is not steep. `luck` is the tree's own draw. */
export const stand = (at: vec2, base: number, steep: number, luck: number) => {
  const treeline = treelineAt(at)
  const clump = smoothstep(0.18, 0.4, noise2(vec2(at * 0.7 + vec2(3, 3))) + 0.3 * luck)
  // The ring is measured as the range's is, so ahead it is z, as the belt always was.
  const out = max(abs(at.y), abs(at.x) - 2)
  const belt = smoothstep(6.4, 7.6, out) * (1 - smoothstep(22.2, 23.4, out)) * smoothstep(1.1, 1.4, length(vec2((at - vec2(-0.67, -14.3)) / vec2(1.5, 1.6))))

  return smoothstep(treeline, treeline - 0.45, base) * clump * belt * step01(base - WATER - 0.03) * smoothstep(1.15, 0.75, steep)
}

/** The land's color with the forest floor laid in: earth and grass on gentle ground up to the treeline, gold in autumn, snow in the cold. `up` is how level the ground lies, `grain` its fine noise. */
export const forestFloor = (albedo: vec3, height: number, up: number, grain: number) => {
  const cover = smoothstep(2.05, 1.5, height + 0.5 * (grain - 0.5)) * smoothstep(0.42, 0.66, up + 0.2 * (grain - 0.5)) * step01(height - WATER - 0.02)
  const grass = vec3(mix(mix(vec3(0.075, 0.06, 0.04), vec3(0.045, 0.085, 0.024), GREEN), vec3(0.17, 0.115, 0.035), AUTUMN_GOLD) * (0.55 + 0.9 * grain))
  const turf = vec3(mix(vec3(0.065, 0.05, 0.036), grass, smoothstep(0.2, 0.55, grain + 0.3 * up)))

  return vec3(mix(mix(albedo, turf, cover), vec3(0.92, 0.95, 1), cover * COLD * 0.9))
}
