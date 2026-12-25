// Packs the flight routes before the stars, then the buildings, limbs, plots and finds in both views.
// Run after editing this file or running scripts/pack-stars.mts. The counts are in shader/roster.ts and shader/solids.ts.
//   node scripts/pack-parts.mts          writes both tables
//   node scripts/pack-parts.mts --check  fails if the routes or parts are out of date
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STAR_FROM } from '../shader/stars.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** The 5 laps share their ends and some return legs. `way` in shader/flight.ts retraces those stops. */
const STOPS: [x: number, height: number, z: number, heading: number][] = [
  // Each lap starts at the first 2 stops and ends at the third.
  [0, 1.7, 0, 0], [-0.3, 1.9, 4.5, 0], [-2.5, 1.7, 1.2, 0.3],
  // Figure of eight.
  [-0.8, 2.3, 9, 0], [-1, 3, 13.4, 0.1], [-1.3, 2.4, 16.6, 0.5], [0.8, 3, 17.7, 0.5], [3, 3.6, 17.8, -0.2],
  [6.1, 2.5, 15.2, -0.9], [7.9, 1.9, 11, -1.4], [6.2, 1.6, 7, -0.9], [2.6, 1.6, 5, -0.4], [-0.6, 1.9, 7.5, -0.1],
  [-1, 3, 13, 0], [-1.9, 2.8, 15.9, -0.6], [-4.9, 3.5, 15, -1.2], [-7.6, 2.3, 12.6, -0.3], [-8.4, 1.9, 8.6, 0.8],
  [-6, 1.7, 4.6, 0.6],
  // Left summit, saddle and river.
  [-3.2, 1.8, 4.4, 0.4], [-1, 3, 13.2, 0], [-1.4, 1.5, 10.9, 0.2], [-2.2, 0.8, 9.4, 0.3], [-0.2, 0.8, 9.5, 1],
  [2.4, 0.8, 9.6, 1.2], [4.8, 1.3, 9.4, 0.6], [6, 1.8, 7.4, -0.4], [3.6, 1.7, 5, -0.6], [0.8, 2.3, 3.6, -0.2],
  [-1.2, 2.3, 2.4, 0.1],
  // Right summit and lake.
  [-2.4, 2, 11.6, 0.6], [-3.6, 0.9, 9.9, 0.9], [-1.6, 0.7, 9.5, 0.6], [0.2, 1, 8.9, -0.1],
  [0.4, 1.9, 7, -0.4], [-0.6, 2.5, 5, -0.2], [-1.6, 2.4, 3.4, 0], [-2.2, 2, 2.2, 0.2],
  // Valley behind home.
  [1, 2, 5, 2], [1, 2, 2, 3], [0, 2, -2, 3], [0, 1, -6, 3], [-0.5, 1, -9, 3],
  [-0.5, 1, -12, 3], [-1, 1, -14, 3], [-1, 1, -17, 3], [-1, 1, -19, 2], [0, 2, -17, 1],
  [0, 2, -14, 0], [0, 2, -9, 0], [0, 2, -6, 0], [0, 2, -3, 0], [-1, 2, 0, 0], [-2, 2, 1, 0],
  // Over the climbers' flag.
  [-0.8, 2.4, 8, -0.1], [-1.2, 3.1, 10.6, -0.3], [-1.4, 3.8, 11.9, -0.8], [-2.2, 4.2, 12.2, -0.6], [-3.1, 4.4, 12.3, -0.1],
  [-4, 4.3, 12.5, 0.5], [-4.7, 4.2, 13.3, 1.2], [-4.9, 4.4, 14.3, 1.5], [-4.3, 4.8, 15.4, 0.9], [-2.6, 4.6, 15.6, 0.2],
  [-1.6, 4.3, 14.6, -0.6], [-1, 3.5, 12.6, -1], [-0.6, 2.8, 10, -0.5], [-1, 2.4, 7, -0.2], [-1.6, 2.1, 4.6, 0],
  [-2.1, 1.9, 2.8, 0.2],
]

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
  { name: 'the old temple', scale: 22, long: 26, deep: 18, top: 60, walled: 2, solids: [
    [0, 0, 18, 13, -8, 9, 5, 0], // the hall under its steep roof
    [0, 0, 11, 6, 9, 30, 8, 0], // the raised roof on it
    [18, 0, 5, 5, -8, 10, 6, 0], // the porch
    [18, 0, 2, 0, 20, 26, 0, 12], // carved heads on the gables' ends
    [-12, 0, 2, 0, 42, 48, 0, 12],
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

/** Start and end of each carved limb in hundredths of the figure. Each god has 8 limbs. */
const LIMBS: [x: number, y: number, z: number, radius: number, endX: number, endY: number, endZ: number, tip: number][] = [
  // Odin: beard, spear and its head, a raven on each shoulder, the hat's crown, the arm with the spear and the other on his breast.
  [3, 75, 8, 5, 6, 54, 10, 1],
  [20, 3, 8, 1, 20, 90, 8, 1],
  [20, 90, 8, 4, 20, 101, 8, 0],
  [14, 75, 2, 4, 20, 69, 2, 1],
  [14, 80, 2, 3, 19, 80, 2, 0],
  [2, 88, 3, 7, -1, 97, 3, 2],
  [9, 63, 5, 5, 20, 54, 8, 4],
  [-9, 63, 5, 5, -2, 45, 12, 4],
  // Thor: beard, the hammer's head over his own and its shaft, legs apart, an iron cap, both upper arms, the lifted forearm and the hand at the belt.
  [0, 75, 7, 6, 0, 60, 10, 2],
  [9, 95, 4, 6, 26, 95, 4, 6],
  [18, 72, 5, 2, 18, 95, 4, 2],
  [6, 30, 2, 7, 8, 6, 2, 6],
  [0, 83, 3, 7, 0, 86, 2, 6],
  [10, 65, 2, 6, 20, 60, 4, 5],
  [20, 60, 4, 5, 18, 80, 5, 4],
  [-20, 60, 4, 5, -7, 43, 10, 4],
  // Freyja: braids, a band round her hair, her necklace, a cat sitting on each side, folded arms and the cats' ears.
  [5, 80, 6, 3, 6, 45, 10, 2],
  [0, 84, 2, 7, 0, 86, 2, 7],
  [0, 65, 8, 3, 3, 66, 8, 2],
  [22, 7, 5, 7, 20, 20, 5, 4],
  [19, 26, 7, 5, 18, 26, 9, 4],
  [9, 62, 3, 4, 1, 45, 12, 3],
  [22, 28, 7, 2, 22, 34, 7, 0],
  [16, 28, 7, 2, 15, 34, 7, 0],
]
/** The app's cap on numbers charges 3.8 less than 38, so sizes go into the table in tenths. */
const tenth = (n: number) => {
  const hundredths = Math.round(n * 100)
  if (!Number.isSafeInteger(hundredths) || hundredths / 100 !== n) throw Error(`Cannot store ${n} in hundredths`)
  return hundredths / 1000
}
/** Rounding the tenths recovers a. The signed remainder in thousandths gives b. */
const paired = (a: number, b: number) => {
  if (!Number.isInteger(a) || !Number.isInteger(b) || Math.abs(b) >= 50) throw Error(`Cannot pack ${a} and ${b}`)
  return (100 * a + b) / 1000
}
if (STOPS.length !== 2 * STAR_FROM) throw Error(`${STOPS.length} stops do not fit the ${STAR_FROM} route rows before the stars`)
const routes: string[] = []
for (let i = 0; i < STOPS.length; i += 2) {
  const [x, y, z, w] = STOPS[i]
  const [u, v, s, t] = STOPS[i + 1]
  routes.push(`  [${paired(x * 10, y * 10)}, ${paired(z * 10, w * 10)}, ${paired(u * 10, v * 10)}, ${paired(s * 10, t * 10)}],\n`)
}
/** The shrines and the hidden finds, number 71 and up of `roster`: x and z in the world, what it is (`cast`) and its size, below 0 for one that comes
 * only now and then. Where each shows is in specs/hidden-finds.md. */
const FINDS: [x: number, z: number, kind: number, size: number][] = [
  [-7.1, 13.95, 3, 0.3],
  [6.65, 13.75, 4, 0.3],
  [-3, 9, 5, -0.26],
  [-4.2, 9, 6, 0.16],
  [-3, 13, 7, 0.07],
  [-3, 13, 7, 0.07],
  [-5.25, 13.45, 10, 0.26],
  [-1.05, 12.2, 0, 0.1],
  [1.3, 12.3, 8, 0.16],
  [-2, 8.6, 9, -0.24],
]

const solids: string[] = []
const shapes = SHAPES.map(s => {
  const first = solids.length
  for (const [i, [x, z, long, wide, foot, eaves, falls, ends]] of s.solids.entries()) {
    if (long + (i < s.walled ? 2 : 0) >= 30) throw Error(`${s.name}: half length overlaps the rail marker`)
    // Eaves use hundredths so a wall meets the slope of its overhanging roof exactly.
    if (i < s.walled) {
      solids.push(`  [${paired(long, x)}, ${paired(wide, z)}, ${paired(foot, 0)}, ${paired(2 * eaves + Math.max(falls, ends), 0)}],\n`)
      solids.push(`  [${paired(long + 2, x)}, ${paired(wide + 2, z)}, ${paired(eaves - 1, falls)}, ${paired(2 * eaves, ends)}],\n`)
    } else {
      // 30 marks a part without a separate roof. Even a rail with zero width needs a thin edge.
      solids.push(`  [${paired(long + 30, x)}, ${paired(wide, z)}, ${paired(foot, falls)}, ${paired(2 * eaves, ends)}],\n`)
    }
  }
  return `  // ${s.name}\n  [${paired(first, solids.length - first)}, ${tenth(s.scale)}, ${tenth(s.top)}, ${paired(s.long, s.deep)}],\n`
})
const rows = [
  ...solids,
  ...shapes,
  // Centre the small fields on 4. Only the end depth needs the third decimal place.
  ...LIMBS.map(([a, b, c, d, e, f, g, h]) => `  [${paired(a, (c - 4) * 10)}, ${paired(b, (d - 4) * 10)}, ${paired(e, g - 4)}, ${paired(f, (h - 4) * 10)}],\n`),
  ...PLOTS.map(([a, b, c, d, what]) => `${what && `  // ${what}\n`}  [${tenth(a)}, ${tenth(b)}, ${tenth(c)}, ${d}],\n`),
  ...FINDS.map(([x, z, what, size]) => `  [${tenth(x)}, ${tenth(z)}, ${what}, ${size}],\n`),
]
const START = "  // The buildings' solids, written by scripts/pack-parts.mts.\n"
for (const file of ['shader/ways.ts', 'shader-fixed/stars.ts']) {
  const path = join(root, file)
  const current = readFileSync(path, 'utf8')
  let code = current
  if (file === 'shader/ways.ts') {
    const marker = 'export const WAY = table([\n'
    const start = code.indexOf(marker)
    const stars = code.indexOf('  // The real stars, written by scripts/pack-stars.mts.')
    if (start < 0 || stars <= start) throw Error(`${file}: cannot find the flight routes`)
    code = code.slice(0, start + marker.length) + routes.join('') + code.slice(stars)
  }
  const end = code.indexOf('\n])\n') + 1
  const from = code.indexOf(START)
  if (!end || from >= end) throw Error(`${file}: cannot find the end of the star table`)
  const out = code.slice(0, from < 0 ? end : from) + START + rows.join('') + code.slice(end)
  if (!process.argv.includes('--check')) {
    writeFileSync(path, out)
  } else if (current !== out) {
    console.error(`${file} is out of date: run node scripts/pack-parts.mts`)
    process.exit(1)
  }
}
console.log(`SOLID_COUNT ${solids.length}, SHAPE_COUNT ${SHAPES.length}, ${PLOTS.length} plots, ${FINDS.length} finds, ${rows.length} rows, the largest shape with its roofs ${Math.max(...SHAPES.map(s => s.solids.length + s.walled))}`)
