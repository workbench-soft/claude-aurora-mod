// Builds hooks/terminal-palette.ts: the fixed colours the terminal scene draws with all session.
// The terminal keeps about 1024 colour pairs and snaps the rest to old ones, so a scene that drifts through the day
// must reuse the same colours. FINE colours fill flat cells, 400 pairs with themselves. COARSE colours draw the
// two-colour cells at edges and the stars, 24 by 24 pairs. Together they stay under 1024.
// Run after changing the scene's colours:  node scripts/terminal-palette.mts
import { register } from 'node:module'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

// The hooks import each other without an extension, as the engine allows.
register('data:text/javascript,export async function resolve(s,c,n){try{return await n(s,c)}catch(e){if(s.startsWith("."))return n(s+".ts",c);throw e}}')
const { colourAt, STAR } = await import('../hooks/night.ts')
const { lightAt } = await import('../hooks/day.ts')

type Rgb = [number, number, number]
const root = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Every distinct colour the scene shows over a day and 8 nights, at a 4 level grain. */
function sample(): Rgb[] {
  const [columns, rows] = [120, 34]
  const high = rows * 2
  const times: number[] = []
  for (let t = 0; t < 300; t += 1) times.push(t)
  for (let day = 1; day < 8; day++) for (const at of [0.05, 0.15, 0.9]) times.push((day - 0.8 + at) * 300)

  const seen = new Map<number, Rgb>()
  const add = (c: Rgb) => seen.set(((c[0] >> 2) << 12) | ((c[1] >> 2) << 6) | (c[2] >> 2), c.map(Math.round) as Rgb)
  for (const t of times) {
    const light = lightAt(t, columns, high)
    for (let y = 0; y < high; y += 2) for (let x = 0; x < columns * 2; x += 2) add(colourAt(x / 2, y, high, t, 0.42, light))
  }
  add(STAR)
  return [...seen.values()]
}

/** Median cut: splits the widest box until there are `count`, then takes each box's mean. */
function cut(colours: Rgb[], count: number): Rgb[] {
  const boxes = [colours]
  const spread = (box: Rgb[], k: number) => {
    let lo = 255
    let hi = 0
    for (const c of box) [lo, hi] = [Math.min(lo, c[k]), Math.max(hi, c[k])]
    return (hi - lo) * box.length ** 0.25
  }

  while (boxes.length < count) {
    let pick = { box: 0, channel: 0, width: -1 }
    boxes.forEach((box, i) => [0, 1, 2].forEach(k => {
      const width = spread(box, k)
      if (width > pick.width) pick = { box: i, channel: k, width }
    }))
    const box = boxes[pick.box]!.sort((a, b) => a[pick.channel] - b[pick.channel])
    boxes.splice(pick.box, 1, box.slice(0, box.length >> 1), box.slice(box.length >> 1))
  }

  return boxes.map(box => [0, 1, 2].map(k => Math.round(box.reduce((sum, c) => sum + c[k], 0) / box.length)) as Rgb)
}

const hex = (c: Rgb) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')
const list = (colours: Rgb[]) => colours.map(hex).map(h => `'${h}'`).join(', ')
const colours = sample()

writeFileSync(
  join(root, 'hooks/terminal-palette.ts'),
  `// Written by scripts/terminal-palette.mts from the scene's colours. Run it again after changing them.\n` +
    `export const FINE = [${list(cut(colours, 400))}]\n` +
    `export const COARSE = [${list(cut(colours, 24))}]\n`,
)
console.log(`terminal palette: ${colours.length} colours sampled`)
