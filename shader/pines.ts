// The pines: each one stands on the land at its own spot in the world, so the forest has depth,
// shrinks with distance and climbs the slopes to a ragged treeline. `grove` plants them once.
// Every frame each tree is drawn as one upright card facing the camera, the far ones first.
// `treeshape` paints its outline, one of six kinds. The flight draws no tree shadows: a card stretched to hold one
// took the draw past its `cover`, and the app then drops the whole draw. The figures in `crowd`, boats
// and beasts and people and houses, are drawn into the same picture after the trees. No tree grows in the `places` clearings.
//   pines: x distance, y shade of the needles (8 on snow), z its side and kind, all times w, the cover
import { abs, buffer, clamp, dot, floor, fract, length, max, mix, shapes, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { HORIZON } from './drift'
import { AHEAD, EYE, heading, RIGHT } from './flight'
import { atlasAt } from './atlas'
import { stand, treelineAt } from './forest'
import { land } from './land'
import { hash2, noise2 } from './noise'
import { clearing } from './places'
import { ground } from './terrain'
import { drawTree } from './treeshape'

/** Trees across and in depth in one draw, the gap between them, and the corner of the belt ahead in the world.
 *  The grove holds 125 rows more, behind the belt, back to the valley behind home: it runs z -24.3 to 23.8. */
const ACROSS = 228
const DEEP = 71
const TREE_GAP = 56 / ACROSS
const GROVE_CORNER = vec2(-28, 6.4)
/** The nearest a tree is drawn: a nearer card would fill the view. */
const NEAREST = 1.5
const COVER = 2

/** x the ground under the tree, y its height plus twice its kind, 0 where it doesn't grow, zw how the ground slopes east and north. */
export const grove: Buffer = buffer({ once: true, size: [ACROSS, DEEP + 125], float: 32, filter: 'nearest' }, p => {
  const w = vec2(p.cell - vec2(0, 125))
  const a = hash2(vec2(w + vec2(1.37, 17.3)))
  const b = hash2(vec2(w + vec2(2.91, 5.1)))
  const at = vec2(GROVE_CORNER + (w + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)
  const base = ground(at, 0)
  const treeline = treelineAt(at)
  // The slope from the atlas's normal, not four more reads of the land: the shader's code has a size cap.
  const n = vec4(atlasAt(at))
  const slope = vec2(vec2(-n.x, -n.y) / max(n.z, 0.05))

  // Six kinds, gathered in patches: spruce deep in the range and near the treeline, larch in the low patches, pine between,
  // birch and broadleaf groves on the low ground by the water, and now and then a dead snag.
  const c = hash2(vec2(w + vec2(4.73, 9.7)))
  const patch = noise2(vec2(at * 0.33 + vec2(9.1, 4.3))) + 0.22 * smoothstep(9, 19, at.y) + 0.12 * (c - 0.5)
  const conifer = patch > 0.66 || base > treeline - 0.7 ? 0 : patch < 0.42 ? 2 : 1
  const low = noise2(vec2(at * 0.55 + vec2(31, 7))) + 0.5 * smoothstep(1, 0.45, base) + 0.25 * (a - 0.5)
  const leaf = base < treeline - 0.75 && (low > 0.84 || fract(c * 37) > 0.95) ? (fract(b * 53) < 0.55 ? 3 : 4) : conifer
  const kind = fract(a * 91) < 0.022 ? 5 : leaf
  const grows = stand(at, base, length(slope), a) * clearing(at)
  // Three draws per tree: no two share a height, a width or a place. About one in five is a sapling.
  const tall = (0.14 + 0.2 * b * b + 0.06 * c) * mix(0.4, 1, grows) * (kind > 4.5 ? 0.92 : kind > 3.5 ? 1.15 : 1) * (fract(c * 7.3) < 0.2 ? 0.45 : 1)

  return vec4(base, (grows < 0.15 ? 0 : tall) + 2 * kind, slope)
})

// The tree picture is a little under the size of the finished picture: a bigger one costs sharpness everywhere and shows no more.
// Its size is fixed: the app counts the cards' fill in this picture's texels, so in one that grew with the window a large
// window took the draw past its `cover` and lost every tree.
export const pines: Buffer = buffer({ size: [640, 400], filter: 'linear', float: 16 })

// Rows and columns run from the edges of the draw's rows in toward the camera, so near trees cover far ones.
export const cards = shapes(
  { count: 4, instances: ACROSS * DEEP, cover: COVER, draw: 'strip', into: pines, blend: 'over', clear: true },
  (vertex, instance) => {
    // One draw holds 71 of the grove's rows: `heading` picks the ones in front of the camera each frame (`groveRow`).
    const slid = vec2(0, vec4(heading.at(vec2(3, 0))).z)
    const home = vec2(clamp(floor((EYE.xz - GROVE_CORNER) / TREE_GAP) - slid, vec2(0), vec2(ACROSS, DEEP)))
    const row = floor(instance / ACROSS)
    const column = instance - row * ACROSS
    const cell = vec2(vec2(column < home.x ? column : ACROSS - 1 - (column - home.x), row < home.y ? row : DEEP - 1 - (row - home.y)) + slid + vec2(0, 125))
    const tree = vec4(grove.at(cell))
    const kind = floor(tree.y / 2)
    // The tree's place, drawn as the grove drew it.
    const a = hash2(vec2(cell + vec2(1.37, -107.7)))
    const b = hash2(vec2(cell + vec2(2.91, -119.9)))
    const at = vec2(GROVE_CORNER + (cell - vec2(0, 125) + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)
    const depth = dot(vec2(at - EYE.xz), vec2(AHEAD.xz))
    const tall = tree.y - 2 * kind
    const wide = 0.5 * tall
    // A conifer's card narrows to its top, as the tree does: the smaller the cards, the more of them fit the draw's `cover`.
    const reach = wide * (kind < 2.5 || kind > 4.5 ? (floor(vertex / 2) > 0.5 ? 0.3 : 0.9) : 1.05)
    const x = vertex % 2 < 0.5 ? -reach : reach
    const y = mix(-0.02, tall * 1.04, floor(vertex / 2))
    const side = dot(vec2(at - EYE.xz), vec2(RIGHT.xz))
    // The foot of the tree up the picture, times its depth: -depth is the bottom edge, depth the top.
    const foot = ((tree.x - EYE.y) * 1.5 - (0.5 - HORIZON) * depth) * 2

    return {
      at: vec4(((side + x) * 3 * size.y) / size.x, foot + 3 * y, 0, depth),
      a: vec4(x, y / tall, tall, depth),
      b: vec4(b, 0, 0, cell.x + cell.y * 57 + 12000 * kind),
      // The app drops the whole draw once its cards cover more than `cover` windows, and it counts a card that falls
      // outside the picture too. Measured with red trees: a far tree counts as much as a near one, so far trees drawn larger
      // lost the whole forest, and under a high camera the trees below the picture did the same. So a tree is left out when
      // it is too near, off to the side, or above or below the picture.
      // In the view from the lake the draw then still sat within a fifth of `cover`, so one tree in six is left out as well.
      hide: tall < 0.01 || fract(a * 13) < 0.16 || depth < NEAREST || abs(side) > (size.x / (3 * size.y)) * depth + wide || foot > depth || foot + 3.2 * tall < -depth,
    }
  },
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))
    // A ridge nearer than the tree hides it, with a soft edge, so the line doesn't crawl as the camera flies.
    return vec4(drawTree(spot.a, spot.b) * (1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(0.2, 0.4, spot.a.w - behind.x)))
  },
)
