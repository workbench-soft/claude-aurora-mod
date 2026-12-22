// The pines: each one stands on the land at its own spot in the world, so the forest has depth,
// shrinks with distance and climbs the slopes to a ragged treeline. `grove` plants them once.
// Every frame each tree is drawn as one upright card facing the camera, the far ones first.
// `treeshape` paints its outline, one of six kinds, and `treeshadow` its shadow on the ground. The figures in `crowd`, boats
// and beasts and people and houses, are drawn into the same picture after the trees. No tree grows in the `places` clearings.
//   pines: x distance, y shade of the needles (8 on snow), z its side and kind, all times w, the cover
import { abs, buffer, clamp, dot, floor, fract, length, max, min, mix, shapes, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { atlasAt } from './atlas'
import { stand, treelineAt } from './forest'
import { land } from './land'
import { hash2, noise2 } from './noise'
import { clearing } from './places'
import { ground } from './terrain'
import { slotOf } from './treekind'
import { drawTree } from './treeshape'
import { SHADOW_RUN, SHADOW_WAY, shadowOf } from './treeshadow'

/** Trees across and in depth, the gap between them, and the grove's corner in the world. Rows past `DEEP` are a second,
 * narrower grove of `NARROW` columns from `VALLEY_CORNER`, on the valley floor behind home. */
const ACROSS = 228
const DEEP = 71
const NARROW = 72
const TREE_GAP = 56 / ACROSS
const GROVE_CORNER = vec2(-28, 6.4)
const VALLEY_CORNER = vec2(-9, -24.6)
/** Where the tree of a cell stands, with its own draws `a` and `b`. */
const spotOf = (cell: vec2, a: number, b: number) =>
  vec2((cell.y < DEEP - 0.5 ? GROVE_CORNER : vec2(VALLEY_CORNER - vec2(0, DEEP * TREE_GAP))) + (cell + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)

/** x the ground under the tree, y how well it grows there plus twice its kind, zw how the ground slopes east and north. */
export const grove: Buffer = buffer({ once: true, size: [ACROSS, 2 * DEEP], float: 32, filter: 'nearest' }, p => {
  const a = hash2(vec2(p.cell + vec2(1.37, 17.3)))
  const b = hash2(vec2(p.cell + vec2(2.91, 5.1)))
  const at = vec2(spotOf(p.cell, a, b))
  const base = ground(at, 0)
  const treeline = treelineAt(at)
  // The slope from the atlas's normal, not four more reads of the land: the shader's code has a size cap.
  const n = vec4(atlasAt(at))
  const slope = vec2(vec2(-n.x, -n.y) / max(n.z, 0.05))

  // Six kinds, gathered in patches: spruce deep in the range and near the treeline, larch in the low patches, pine between,
  // birch and broadleaf groves on the low ground by the water, and now and then a dead snag.
  const c = hash2(vec2(p.cell + vec2(4.73, 9.7)))
  const patch = noise2(vec2(at * 0.33 + vec2(9.1, 4.3))) + 0.22 * smoothstep(9, 19, at.y) + 0.12 * (c - 0.5)
  const conifer = patch > 0.66 || base > treeline - 0.7 ? 0 : patch < 0.42 ? 2 : 1
  const low = noise2(vec2(at * 0.55 + vec2(31, 7))) + 0.5 * smoothstep(1, 0.45, base) + 0.25 * (a - 0.5)
  const leaf = base < treeline - 0.75 && (low > 0.84 || fract(c * 37) > 0.95) ? (fract(b * 53) < 0.55 ? 3 : 4) : conifer
  const kind = fract(a * 91) < 0.022 ? 5 : leaf

  return vec4(base, stand(at, base, length(slope), a) * clearing(at) + 2 * kind, slope)
})

// The tree picture is a little under the size of the finished picture: a bigger one costs sharpness everywhere and shows no more.
export const pines: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 })

/** The card of the tree in `cell`: corner `vertex` of three. */
const card = (vertex: number, cell: vec2) => {
  const tree = vec4(grove.at(cell))
  const kind = floor(tree.y / 2)
  const grows = tree.y - 2 * kind
  // Three draws per tree: no two share a height, a width or a place. About one in five is a sapling.
  const a = hash2(vec2(cell + vec2(1.37, 17.3)))
  const b = hash2(vec2(cell + vec2(2.91, 5.1)))
  const c = hash2(vec2(cell + vec2(4.73, 9.7)))
  const at = vec2(spotOf(cell, a, b))
  const tall = (0.14 + 0.2 * b * b + 0.06 * c) * mix(0.4, 1, grows) * (kind > 4.5 ? 0.92 : kind > 3.5 ? 1.15 : 1) * (fract(c * 7.3) < 0.2 ? 0.45 : 1)
  const depth = dot(vec2(at - EYE.xz), vec2(AHEAD.xz))
  const wide = 0.5 * tall + 0.006 * max(depth, 0)
  // The card is stretched to hold the shadow: its tip falls down the slope, as the camera sees the ground there.
  const across = dot(vec2(tree.zw), vec2(RIGHT.xz))
  const rise = max(dot(vec2(tree.zw), vec2(AHEAD.xz)) + (EYE.y - tree.x) / max(depth, 0.05), 0.03)
  const tip = vec2(vec2(SHADOW_WAY.x, across * SHADOW_WAY.x + rise * SHADOW_WAY.y) * (SHADOW_RUN * tall))
  // One triangle twice the card's size holds the card: a draw may hold at most 65536 corners, and three a tree fit both groves.
  const left = min(-wide, tip.x - 0.3 * tall)
  const spill = 0.3 * tall * min(1, abs(across) + rise)
  const low = min(-0.02, tip.y) - spill
  const x = vertex > 0.5 && vertex < 1.5 ? 2 * max(wide, tip.x + 0.3 * tall) - left : left
  const y = vertex > 1.5 ? 2 * max(tall * 1.04, tip.y + spill) - low : low

  return {
    at: vec4(((dot(vec2(at - EYE.xz), vec2(RIGHT.xz)) + x) * 3 * size.y) / size.x, ((tree.x + y - EYE.y) * 1.5 - (0.5 - HORIZON) * depth) * 2, 0, depth),
    a: vec4(x, y / tall, tall, depth),
    b: vec4(b, across, rise, cell.x + cell.y * 57 + 5000 * kind),
    hide: grows < 0.15 || depth < 0.05,
  }
}
/** A row and column of `across` in a grove from `corner`, `first` rows into the buffer, ordered from the grove's edges in toward the
 * camera, so near trees cover far ones. */
const cellOf = (instance: number, across: number, corner: vec2, first: number) => {
  const home = vec2(clamp(floor((EYE.xz - corner) / TREE_GAP), vec2(0), vec2(across, DEEP)))
  const row = floor(instance / across)
  const column = instance - row * across

  return vec2(column < home.x ? column : across - 1 - (column - home.x), (row < home.y ? row : DEEP - 1 - (row - home.y)) + first)
}
export const cards = shapes(
  { count: 3, instances: (ACROSS + NARROW) * DEEP, cover: 1, draw: 'strip', into: pines, blend: 'over', clear: true },
  (vertex, instance) =>
    card(vertex, instance < ACROSS * DEEP ? cellOf(instance, ACROSS, GROVE_CORNER, 0) : cellOf(instance - ACROSS * DEEP, NARROW, VALLEY_CORNER, DEEP)),
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))
    // A ridge nearer than the tree hides it, with a soft edge, so the line doesn't crawl as the camera flies.
    const drawn = vec4(drawTree(spot.a, spot.b) * (1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(0.2, 0.4, spot.a.w - behind.x)))
    const dark = shadowOf(spot.a, spot.b, behind, spot.uv.y) * (1 - drawn.w)

    return vec4(drawn + vec4(spot.a.w, 0, 0.15 + slotOf(floor(spot.b.w / 5000 + 0.1)) * 0.35, 1) * dark)
  },
)
