// Where the forest grows on the land and the texture of its canopy from afar.
// The pines themselves stand in `pines`.
import { smoothstep, vec2 } from 'claude-code/shader'
import { fbm2, noise2 } from './noise'

/** Pines cover the lower, gentler slopes in clumps, thinning out toward the treeline. */
export const forestCover = (xz: vec2, height: number, up: number) => {
  const clump = fbm2(vec2(xz * 0.9))

  return smoothstep(1.8, 1.25, height + 0.6 * (clump - 0.5)) * smoothstep(0.55, 0.72, up) * smoothstep(0.25, 0.45, clump + 0.3)
}

/** The canopy seen from afar: crowns and the gaps between them, 1 on a lit crown. */
export const canopy = (xz: vec2) => smoothstep(0.3, 0.75, noise2(vec2(xz * 28)) * 0.55 + noise2(vec2(xz * 75)) * 0.45)
