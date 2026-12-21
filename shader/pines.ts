// The pines: each one stands on the land at its own spot in the world, so the forest has depth,
// shrinks with distance and climbs the slopes to a ragged treeline. `grove` plants them once.
// Every frame each tree is drawn as one upright card facing the camera, the far ones first.
// `treeshape` paints its outline, one of six kinds, and `treeshadow` its shadow on the ground. The boats in `boats` are drawn into the same picture first.
//   pines: x distance, y shade of the needles (8 on snow), z its side and kind, all times w, the cover
import { abs, buffer, clamp, dot, floor, fract, max, min, mix, shapes, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { land } from './land'
import { hash2, noise2, step01 } from './noise'
import { ground, WATER } from './terrain'
import { drawTree } from './treeshape'
import { SHADOW_RUN, SHADOW_WAY, shadowOf } from './treeshadow'

/** Trees across and in depth, the gap between them, and the grove's corner in the world. */
const ACROSS = 228
const DEEP = 71
const TREE_GAP = 56 / ACROSS
const GROVE_CORNER = vec2(-28, 6.4)

/** x the ground under the tree, y how well it grows there plus twice its kind, zw how the ground slopes east and north. */
export const grove: Buffer = buffer({ once: true, size: [ACROSS, DEEP], float: 32, filter: 'nearest' }, p => {
  const a = hash2(vec2(p.cell + vec2(1.37, 17.3)))
  const b = hash2(vec2(p.cell + vec2(2.91, 5.1)))
  const at = vec2(GROVE_CORNER + (p.cell + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)
  const base = ground(at, 0)
  const treeline = 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
  const clump = smoothstep(0.18, 0.4, noise2(vec2(at * 0.7 + vec2(3, 3))) + 0.3 * a)
  const belt = smoothstep(6.4, 7.6, at.y) * (1 - smoothstep(22.2, 23.4, at.y))

  // Six kinds, gathered in patches: spruce deep in the range and near the treeline, larch in the low patches, pine between,
  // birch and broadleaf groves on the low ground by the water, and now and then a dead snag.
  const c = hash2(vec2(p.cell + vec2(4.73, 9.7)))
  const patch = noise2(vec2(at * 0.33 + vec2(9.1, 4.3))) + 0.22 * smoothstep(9, 19, at.y) + 0.12 * (c - 0.5)
  const conifer = patch > 0.66 || base > treeline - 0.7 ? 0 : patch < 0.42 ? 2 : 1
  const low = noise2(vec2(at * 0.55 + vec2(31, 7))) + 0.5 * smoothstep(1, 0.45, base) + 0.25 * (a - 0.5)
  const leaf = base < treeline - 0.75 && (low > 0.84 || fract(c * 37) > 0.95) ? (fract(b * 53) < 0.55 ? 3 : 4) : conifer
  const kind = fract(a * 91) < 0.022 ? 5 : leaf
  const slope = vec2(ground(vec2(at + vec2(0.04, 0)), 0) - ground(vec2(at - vec2(0.04, 0)), 0), ground(vec2(at + vec2(0, 0.04)), 0) - ground(vec2(at - vec2(0, 0.04)), 0))

  return vec4(base, smoothstep(treeline, treeline - 0.45, base) * clump * belt * step01(base - WATER - 0.03) + 2 * kind, slope / 0.08)
})

export const pines: Buffer = buffer({ scale: 0.6, filter: 'linear', float: 16 })

// Rows and columns run from the edges of the grove in toward the camera, so near trees cover far ones.
const HOME = vec2(clamp(floor((EYE.xz - GROVE_CORNER) / TREE_GAP), vec2(0), vec2(ACROSS, DEEP)))
export const cards = shapes(
  { count: 4, instances: ACROSS * DEEP, cover: 1, draw: 'strip', into: pines, blend: 'over' },
  (vertex, instance) => {
    const row = floor(instance / ACROSS)
    const column = instance - row * ACROSS
    const cell = vec2(column < HOME.x ? column : ACROSS - 1 - (column - HOME.x), row < HOME.y ? row : DEEP - 1 - (row - HOME.y))
    const tree = vec4(grove.at(cell))
    const kind = floor(tree.y / 2)
    const grows = tree.y - 2 * kind
    // Three draws per tree: no two share a height, a width or a place.
    const a = hash2(vec2(cell + vec2(1.37, 17.3)))
    const b = hash2(vec2(cell + vec2(2.91, 5.1)))
    const c = hash2(vec2(cell + vec2(4.73, 9.7)))
    const at = vec2(GROVE_CORNER + (cell + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)
    const tall = (0.14 + 0.2 * b * b + 0.06 * c) * mix(0.4, 1, grows) * (kind > 4.5 ? 0.92 : kind > 3.5 ? 1.15 : 1)
    const depth = dot(vec2(at - EYE.xz), vec2(AHEAD.xz))
    const wide = 0.5 * tall + 0.006 * max(depth, 0)
    // The card is stretched to hold the shadow: its tip falls down the slope, as the camera sees the ground there.
    const across = dot(vec2(tree.zw), vec2(RIGHT.xz))
    const rise = max(dot(vec2(tree.zw), vec2(AHEAD.xz)) + (EYE.y - tree.x) / max(depth, 0.05), 0.03)
    const tip = vec2(vec2(SHADOW_WAY.x, across * SHADOW_WAY.x + rise * SHADOW_WAY.y) * (SHADOW_RUN * tall))
    const x = vertex % 2 < 0.5 ? min(-wide, tip.x - 0.3 * tall) : max(wide, tip.x + 0.3 * tall)
    const y = mix(min(-0.02, tip.y) - 0.3 * tall * min(1, abs(across) + rise), tall * 1.04, floor(vertex / 2))

    return {
      at: vec4(((dot(vec2(at - EYE.xz), vec2(RIGHT.xz)) + x) * 3 * size.y) / size.x, ((tree.x + y - EYE.y) * 1.5 - (0.5 - HORIZON) * depth) * 2, 0, depth),
      a: vec4(x, y / tall, tall, depth),
      b: vec4(b, across, rise, cell.x + cell.y * 57 + 5000 * kind),
      hide: grows < 0.15 || depth < 0.05,
    }
  },
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))
    const drawn = vec4(behind.y > 0.5 && spot.a.w > behind.x + 0.3 ? vec4(0) : vec4(drawTree(spot.a, spot.b)))
    const dark = shadowOf(spot.a, spot.b, behind, spot.uv.y) * (1 - drawn.w)

    return vec4(drawn + vec4(spot.a.w, 0, 0.15 + floor(spot.b.w / 5000 + 0.1) * 0.35, 1) * dark)
  },
)
