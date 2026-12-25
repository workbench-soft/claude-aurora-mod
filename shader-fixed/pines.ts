// The trees: each one stands on the land at its own spot, so the forest has
// depth, shrinks with distance and climbs the slopes to a ragged treeline.
// They grow where the flight's do (`stand`, `clearing`), each is one of the flight's six kinds (`kindAt`) and takes the
// flight's outline (`drawTree`). Drawn once into a buffer, slice by slice from far to near, and lit every frame by `pinelight`.
//   pines: x cover, y distance / 32, z twice the kind's slot plus the shade of the needles, 1.9 for a birch's white bark
//          (off the trees: the shade at a tree's foot), w how far below on the screen the tree's foot is, in screen heights * 4.5
import { abs, buffer, floor, length, max, mix, pow, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { kindAt, stand, treeFields } from '../shader/forest'
import { heightAt } from './heightmap'
import { hash1, step01 } from '../shader/noise'
import { clearing } from '../shader/places'
import { homeOf, HOMES } from '../shader/roster'
import { SOLID_CELLS, solidAt } from '../shader/solids'
import { drawTree } from '../shader/treeshape'
import { depthOf, relief } from './relief'
import { bakedView, EYE } from './terrain'

const SLICES = 16
/** The room each tree has, side to side. */
const SPACING = 0.13

export const pines: Buffer = buffer({ once: true, filter: 'linear', float: 16 }, p => {
  const rd = bakedView(p.point)
  const land = vec4(relief.sample(p.uv))
  const reach = land.z > 0.5 ? depthOf(land) * rd.z : 1000
  const ax = rd.x / rd.z
  let out = vec4(0)
  let shade = 0
  for (let j = 0; j < SLICES; j += 1) {
    const k = SLICES - 1 - j
    const slice = 7.5 * pow(1.076, k)
    const cell = floor((ax * slice) / SPACING)
    // Three draws per tree: no two share a height, a width, a place or a kind.
    const a = hash1(cell * 1.37 + k * 17.3)
    const b = hash1(cell * 2.91 + k * 5.1)
    const c = hash1(cell * 4.73 + k * 9.7)
    const z = slice * (1 + (a - 0.5) * 0.045)
    if (z < reach + 0.3) {
      const at = vec2(((cell + 0.5 + (b - 0.5) * 0.5) * SPACING * z) / slice, z)
      const base = heightAt(at)
      // How the ground slopes east and north, for the flight's rule of where a tree can stand.
      const slope = vec2((heightAt(vec2(at + vec2(0.2, 0))) - heightAt(vec2(at - vec2(0.2, 0)))) / 0.4, (heightAt(vec2(at + vec2(0, 0.2))) - base) / 0.2)
      // About one tree in three is left out, so the slope shows between the trees.
      const field = treeFields(at)
      const grows = stand(at, base, field, length(slope), a) * clearing(at) * step01(hash1(cell * 7.13 + k * 3.7) - 0.3)
      const kind = kindAt(at, base, field, a, b, c)
      const tall = (0.22 + 0.3 * b * b + 0.1 * c) * mix(0.45, 1, grows) * (kind > 4.5 ? 0.92 : kind > 3.5 ? 1.15 : 1)
      const y = EYE.y + (rd.y / rd.z) * z
      const up = (y - base) / tall
      const dx = ax * z - at.x
      // A soft round shade lies on the ground about the trunk's foot: that is what stands the tree on the land.
      shade = max(shade, smoothstep(1, 0.2, length(vec2(dx / (0.42 * tall), (up - 0.01) / 0.05))) * step01(grows - 0.15))
      if (grows > 0.15 && abs(dx) < 0.6 * tall && up > -0.08 && up < 1.04) {
        // The flight's outline, drawn for summer: the 2D view lays the cold's snow and frost on each frame.
        const drawn = vec4(drawTree(vec4(dx, up, tall, z), vec4(b, 0, 0, cell + 300 + 600 * k + 12000 * kind), 0))
        const tree = drawn.w
        if (tree > 0) {
          const lit = drawn.y / tree
          const packed = 2 * floor(drawn.z / tree / 0.35 + 0.02) + (lit > 1.4 ? 1.9 : lit)
          const over = out.x > 0 ? tree : 1
          // Kind and shade can't blend between two trees: the nearer tree gives them where it covers more than half.
          out = vec4(max(out.x, tree), mix(out.y, z / 32, over), tree > 0.5 || out.x <= 0 ? packed : out.z, mix(out.w, ((up * tall) / z) * 6.75, over))
        }
      }
    }
  }

  return vec4(out.xy, out.x > 0.02 ? out.z : shade, out.w)
})

/** The buildings' solids (`solids`), unpacked once, then a texel for where each home stands (`homeOf`). */
export const SOLID_ROW = 0
export const SOLIDS: Buffer = buffer({ once: true, size: [SOLID_CELLS + HOMES, 1], float: 32, filter: 'nearest' }, p => (p.cell.x > SOLID_CELLS - 0.5 ? homeOf(floor(p.cell.x) - SOLID_CELLS + 22) : solidAt(floor(p.cell.x))))
/** Where home `i` stands. */
export const homeAt = (i: number) => vec4(SOLIDS.at(vec2(SOLID_CELLS + i - 22, SOLID_ROW)))
