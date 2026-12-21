// How a tree's kind and its sunny side are written into the tree picture, so that two trees blended at an edge
// give a colour between them and no stray line.
import { clamp, dot, mix, smoothstep, vec2 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'
import { RIGHT } from './flight'

/** Where a kind sits in the tree picture. The slots run in the order of the kinds' colours: spruce, pine, broadleaf, larch, birch, tuft, snag, boat. */
export const slotOf = (kind: number) => (kind < 1.5 ? kind : kind < 2.5 ? 3 : kind < 3.5 ? 4 : kind < 4.5 ? 2 : kind < 5.5 ? 6 : kind < 6.5 ? 7 : 5)
/** Which side of a tree the sun is on, as the camera sees it, and how far the sun is up. */
const SUNWARD = dot(vec2(SUN.xz), vec2(RIGHT.xz)) > 0 ? 1 : -1
const SUN_UP = smoothstep(-0.035, 0.01, ELEV)

/** How much lighter or darker the needles are at `side`, -1 at the left rim and 1 at the right: by day the side toward the sun is lighter. */
export const sideLight = (side: number) => mix(1, 0.6 + 0.8 * clamp(0.3 + 0.7 * side * SUNWARD, 0, 1) * (0.8 + 0.2 * side * side), SUN_UP)
