// Packs the buildings' solids into the rows after the stars, in shader/flight.ts and shader-fixed/stars.ts.
// Each view has room for one table, so shader/solids.ts reads the solids from the stars' table. Run it again after a change here,
// and after scripts/pack-stars.mts:
//   node scripts/pack-parts.mts
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** A box with a roof, in fiftieths of the building's length: its middle along and across (0 or below, as it is packed), half its length and half its width, its foot
 * and its eaves. `falls` is how steep the roof is, in quarters, and `ways` where it slopes: 2 across, 1 along, 3 both, 0 no roof. */
type Solid = [middle: number, across: number, long: number, wide: number, foot: number, eaves: number, falls: number, ways: number]

/** The stave church of Borgund. The first six get walls and a wider roof over them (`WALLED` in solids.ts), the rest are one piece each. */
const CHURCH: Solid[] = [
  [-7, 0, 16, 15, -8, 6, 5, 3], // the open gallery round the foot
  [-7, 0, 11, 10, 5, 19, 6, 3], // the aisles
  [-7, 0, 10, 6, 20, 32, 8, 2], // the raised nave
  [-7, 0, 4, 4, 35, 53, 6, 3], // the ridge turret, first stage
  [-7, 0, 2, 2, 55, 62, 6, 3], // and second
  [12, 0, 8, 5, 5, 19, 8, 2], // the chancel
  [-7, 0, 2, 2, 65, 65, 28, 3], // the spire
  [15, 0, 10, 11, -8, 6, 5, 3], // the chancel's gallery
  [22, 0, 5, 5, 5, 15, 6, 3], // the apse
  [22, 0, 2, 2, 15, 25, 20, 3], // the apse's turret
  [-26, 0, 5, 5, -8, 10, 6, 2], // the west porch
  [-7, -19, 5, 5, -8, 10, 6, 1], // the south porch
  [-20, 0, 2, 0, 45, 50, 12, 1], // the dragons' heads on the ends of the nave's ridge
  [6, 0, 2, 0, 45, 50, 12, 1],
]
/** A house: the walls with their roof, the chimney and the annex. */
const HOUSE: Solid[] = [
  [0, 0, 22, 13, -8, 14, 3, 2],
  [6, 0, 1, 1, 14, 29, 0, 0],
  [-10, -15, 8, 8, -8, 10, 3, 1],
]
/** One length of the pier: a deck on posts, and two stacks of fish crates on it. */
const QUAY: Solid[] = [
  [0, 0, 28, 4, -8, 5, 0, 0],
  [-16, -2, 2, 1, 5, 8, 0, 0],
  [12, -2, 3, 1, 5, 7, 0, 0],
]

// Two whole numbers a solid. The app counts a number's bits up to its last 1, so what is mostly 0 sits at the low end.
const numbers = [...CHURCH, ...HOUSE, ...QUAY].flatMap(([middle, across, long, wide, foot, eaves, falls, ways]) => [
  (((middle + 26) * 32 + long) * 32 + wide) * 128 + foot + 8,
  ((eaves * 32 + falls) * 4 + ways) * 32 - across,
])
const rows: string[] = []
for (let i = 0; i < numbers.length; i += 4) {
  rows.push(`  [${[0, 1, 2, 3].map(k => numbers[i + k] ?? 0).join(', ')}],\n`)
}
const START = "  // The buildings' solids, written by scripts/pack-parts.mts.\n"
for (const file of ['shader/flight.ts', 'shader-fixed/stars.ts']) {
  const path = join(root, file)
  const code = readFileSync(path, 'utf8')
  const end = code.indexOf('\n])\n') + 1
  const from = code.indexOf(START)
  writeFileSync(path, code.slice(0, from < 0 ? end : from) + START + rows.join('') + code.slice(end))
}
console.log(`${numbers.length / 2} solids in ${rows.length} rows`)
