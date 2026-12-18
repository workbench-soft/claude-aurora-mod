// The pines: each one stands on the land at its own spot in the world, so the forest has depth,
// shrinks with distance and climbs the slopes to a ragged treeline. `grove` plants them once.
// Every frame each tree is drawn as one upright card facing the camera, the far ones first.
// `treeshape` paints its outline, one of three kinds. The boats in `boats` are drawn into the same picture first.
//   pines: x distance, y shade of the needles (8 on snow), z its side and kind, all times w, the cover
import { buffer, clamp, dot, floor, max, mix, shapes, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { AHEAD, EYE, RIGHT } from './flight'
import { land } from './land'
import { hash2, noise2, step01 } from './noise'
import { ground, WATER } from './terrain'
import { drawTree } from './treeshape'

/** Trees across and in depth, the gap between them, and the grove's corner in the world. */
const ACROSS = 228
const DEEP = 71
const TREE_GAP = 56 / ACROSS
const GROVE_CORNER = vec2(-28, 6.4)

/** x the ground under the tree, y how well it grows there plus twice its kind, zw where it stands. */
export const grove: Buffer = buffer({ once: true, size: [ACROSS, DEEP], float: 32, filter: 'nearest' }, p => {
  const a = hash2(vec2(p.cell + vec2(1.37, 17.3)))
  const b = hash2(vec2(p.cell + vec2(2.91, 5.1)))
  const at = vec2(GROVE_CORNER + (p.cell + 0.5 + (vec2(a, b) - 0.5) * 0.7) * TREE_GAP)
  const base = ground(at, 0)
  const treeline = 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
  const clump = smoothstep(0.18, 0.4, noise2(vec2(at * 0.7 + vec2(3, 3))) + 0.3 * a)
  const belt = smoothstep(6.4, 7.6, at.y) * (1 - smoothstep(22.2, 23.4, at.y))

  // Three kinds, gathered in patches: spruce deep in the range and near the treeline, larch in the low patches, pine between.
  const patch = noise2(vec2(at * 0.33 + vec2(9.1, 4.3))) + 0.22 * smoothstep(9, 19, at.y) + 0.12 * (hash2(vec2(p.cell + vec2(4.73, 9.7))) - 0.5)
  const kind = patch > 0.66 || base > treeline - 0.7 ? 0 : patch < 0.42 ? 2 : 1

  return vec4(base, smoothstep(treeline, treeline - 0.45, base) * clump * belt * step01(base - WATER - 0.03) + 2 * kind, at)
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
    // Three draws per tree: no two share a height, a width, a lean or a branch count.
    const a = hash2(vec2(cell + vec2(1.37, 17.3)))
    const b = hash2(vec2(cell + vec2(2.91, 5.1)))
    const c = hash2(vec2(cell + vec2(4.73, 9.7)))
    const tall = (0.14 + 0.2 * b * b + 0.06 * c) * mix(0.4, 1, grows)
    const side = (vertex % 2) * 2 - 1
    const up = floor(vertex / 2) * 1.04
    const wide = 0.42 * tall + 0.006 * max(dot(vec2(tree.zw - EYE.xz), vec2(AHEAD.xz)), 0)
    const to = vec2(tree.zw + RIGHT.xz * side * wide - EYE.xz)
    const depth = dot(to, vec2(AHEAD.xz))
    const y = tree.x - 0.02 + up * tall

    return {
      at: vec4((dot(to, vec2(RIGHT.xz)) * 3 * size.y) / size.x, ((y - EYE.y) * 1.5 - 0.21 * depth) * 2, 0, depth),
      a: vec4(side * wide, up, tall, depth),
      b: vec4(a, b, c, cell.x + cell.y * 57 + 5000 * kind),
      hide: grows < 0.15 || depth < 0.05,
    }
  },
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))

    return behind.y > 0.5 && spot.a.w > behind.x + 0.3 ? vec4(0) : vec4(drawTree(spot.a, spot.b))
  },
)
