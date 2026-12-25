// Writes the buildings' solids, each shape's row and the village's plots into the rows after the stars, in shader/ways.ts and
// shader-fixed/stars.ts. Each view has room for one table, so shader/solids.ts reads them from the stars' table. Run it again after
// a change here, and after scripts/pack-stars.mts. It prints the numbers that shader/solids.ts names:
//   node scripts/pack-parts.mts
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** A box with a roof, in fiftieths of the building's length: its middle along and across (below 0 is the front), half its length and half its width,
 * its foot, its eaves, and how steeply the roof falls to its long sides and to its ends, in quarters. The app counts a number by its digits, and 0 to 8 are free. */
type Solid = [middle: number, across: number, long: number, wide: number, foot: number, eaves: number, falls: number, ends: number]

/** A shape: its scale in the world in hundredths, half its card's length and width and its height in fiftieths, how many of its first solids
 * are walls with a roof over them that sticks out by 2, and its solids. */
type Shape = { name: string; scale: number; long: number; deep: number; top: number; walled: number; solids: Solid[] }
/** In the order of the kinds of building from 3 on (`houses`): 3 and all below it are houses. */
const SHAPES: Shape[] = [
  { name: 'a house', scale: 15, long: 24, deep: 15, top: 30, walled: 1, solids: [
    [0, 0, 22, 13, -8, 14, 3, 0],
    [6, 0, 1, 1, 14, 29, 0, 0], // the chimney
    [-10, -15, 8, 8, -8, 10, 0, 3], // the annex
  ] },
  { name: 'the smithy', scale: 16, long: 23, deep: 15, top: 38, walled: 1, solids: [
    [4, 0, 17, 12, -8, 10, 4, 0],
    [-17, 0, 5, 6, -8, 16, 5, 5], // the forge's chimney, broad at its foot
    [-17, 0, 3, 3, 16, 36, 0, 0],
    [14, -16, 6, 5, -8, 7, 0, 3], // the coal shed
  ] },
  { name: 'the stables', scale: 30, long: 26, deep: 9, top: 20, walled: 1, solids: [
    [0, 0, 24, 7, -8, 8, 4, 0],
    [6, -5, 3, 3, 8, 14, 0, 4], // the hay door in the roof
  ] },
  { name: 'the town hall', scale: 28, long: 24, deep: 20, top: 63, walled: 2, solids: [
    [0, 0, 22, 11, -8, 26, 4, 0],
    [0, -8, 7, 7, -8, 30, 0, 4], // the front gable over the door
    [0, 0, 3, 3, 36, 52, 0, 0], // the clock turret
    [0, 0, 4, 4, 52, 52, 10, 10], // and its spire
    [0, -18, 5, 3, -8, 2, 0, 0], // the steps
    [15, 4, 1, 1, 30, 43, 0, 0], // the chimneys
    [-15, 4, 1, 1, 30, 43, 0, 0],
  ] },
  { name: 'the stave church of Borgund', scale: 26, long: 32, deep: 20, top: 75, walled: 6, solids: [
    [-7, 0, 16, 15, -8, 6, 5, 5], // the open gallery round the foot
    [-7, 0, 11, 10, 5, 19, 6, 6], // the aisles
    [-7, 0, 10, 6, 20, 32, 8, 0], // the raised nave
    [-7, 0, 4, 4, 35, 53, 6, 6], // the ridge turret, first stage
    [-7, 0, 2, 2, 55, 62, 6, 6], // and second
    [12, 0, 8, 5, 5, 19, 8, 0], // the chancel
    [-7, 0, 2, 2, 65, 65, 28, 28], // the spire
    [15, 0, 10, 11, -8, 6, 5, 5], // the chancel's gallery
    [22, 0, 5, 5, 5, 15, 6, 6], // the apse
    [22, 0, 2, 2, 15, 25, 20, 20], // the apse's turret
    [-26, 0, 5, 5, -8, 10, 6, 0], // the west porch
    [-7, -19, 5, 5, -8, 10, 0, 6], // the south porch
    [-20, 0, 2, 0, 45, 50, 0, 12], // the dragons' heads on the ends of the nave's ridge
    [6, 0, 2, 0, 45, 50, 0, 12],
  ] },
  { name: 'a length of the pier', scale: 49, long: 28, deep: 6, top: 8, walled: 0, solids: [
    [0, 0, 28, 4, -8, 5, 0, 0], // a deck on posts
    [-16, -2, 2, 1, 5, 8, 0, 0], // two stacks of fish crates
    [12, -2, 3, 1, 5, 7, 0, 0],
  ] },
  { name: 'the paddock', scale: 32, long: 25, deep: 15, top: 6, walled: 0, solids: [
    [0, 14, 24, 0, -8, 6, 0, 0],
    [-24, 0, 0, 14, -8, 6, 0, 0],
    [24, 0, 0, 14, -8, 6, 0, 0],
    [0, -14, 24, 0, -8, 6, 0, 0],
  ] },
]
/** The village's plots, numbers 46 and up of `roster`: east and north of the headland's middle in twentieths of a unit, the turn of the long side in
 * tenths of a radian, and the building's kind (`houses`). */
const PLOTS: [east: number, north: number, turn: number, kind: number, what: string][] = [
  [11, 12, 3, 7, 'the church'],
  [-8, -11, 14, 3, 'the boathouse'],
  [-7, -2, -1, 6, 'the town hall'],
  [2, -8, 6, 4, 'the smithy'],
  [0, 11, -2, 5, 'the stables'],
  [1, 8, -2, 9, 'the paddock'],
  [2, -4, -1, 0, 'five more houses'],
  [-15, -2, -1, 1, ''],
  [-14, -8, -1, 0, ''],
  [-3, 13, -3, 2, ''],
  [6, 4, -5, 1, ''],
  [3, -18, -10, 8, "the pier's stem"],
  [1, -23, 0, 8, "the pier's head"],
  [-4, -18, 0, 0, 'the fishing boat at the pier'],
  [6, -20, -10, 0, 'two rowing boats at the pier'],
  [4, -25, 0, 0, ''],
  [-11, -11, 12, 0, 'a boat pulled up by the boathouse'],
  [-5, -5, 0, 0, 'Odin on the square'],
  [9, -11, 0, 0, 'Thor by the shore'],
  [-6, 8, 0, 0, 'Freyja by the stables'],
  [-10, -4, 0, 0, 'the flag before the hall'],
]

const solids = SHAPES.flatMap(s => s.solids)
let first = 0
const shapes = SHAPES.flatMap(s => {
  const row = [`  // ${s.name}\n  [${first}, ${s.solids.length + s.walled}, ${s.scale}, ${s.top}],\n`, `  [${s.long}, ${s.deep}, ${s.walled}, 0],\n`]
  first += s.solids.length

  return row
})
const rows = [
  ...solids.flatMap(s => [`  [${s.slice(0, 4).join(', ')}],\n`, `  [${s.slice(4).join(', ')}],\n`]),
  ...shapes,
  ...PLOTS.map(([a, b, c, d, what]) => `${what && `  // ${what}\n`}  [${a}, ${b}, ${c}, ${d}],\n`),
]
const START = "  // The buildings' solids, written by scripts/pack-parts.mts.\n"
for (const file of ['shader/ways.ts', 'shader-fixed/stars.ts']) {
  const path = join(root, file)
  const code = readFileSync(path, 'utf8')
  const end = code.indexOf('\n])\n') + 1
  const from = code.indexOf(START)
  writeFileSync(path, code.slice(0, from < 0 ? end : from) + START + rows.join('') + code.slice(end))
}
console.log(`SOLID_COUNT ${solids.length}, SHAPE_COUNT ${SHAPES.length}, ${PLOTS.length} plots, ${rows.length} rows, the largest shape with its roofs ${Math.max(...SHAPES.map(s => s.solids.length + s.walled))}`)
