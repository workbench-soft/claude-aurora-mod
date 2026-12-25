// The terminal keeps about 1024 colour pairs and snaps any new pair to an old one, so a scene that drifts through
// the day banded into stale colours. The scene draws with fixed colours instead (hooks/terminal-palette.ts):
// a flat cell takes one of the FINE colours, dithered between the two nearest, and pairs with itself;
// a two-colour cell and a star take COARSE colours. That is at most 400 + 24 * 24 pairs all session.
import { COARSE, FINE } from './terminal-palette'

type Rgb = [number, number, number]

/** The terminal's limit, which the palette keeps under. */
export const MOST_PAIRS = 1024
/** A 4 by 4 ordered dither, as thresholds from 0 to 1. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16)
/** The lookup's grain: colours are looked up 8 levels apart in each channel. */
const GRAIN = 3
const SIDE = 256 >> GRAIN

const parse = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as Rgb
const pack = ([r, g, b]: Rgb) => (r << 16) | (g << 8) | b
const far = (a: Rgb, b: Rgb) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2
const clamp = (c: Rgb): Rgb => c.map(v => Math.max(0, Math.min(255, Math.round(v)))) as Rgb

/** A palette with a lookup of its two nearest colours for each grain of colour, built on first use. */
function palette(hexes: string[]) {
  const colours = hexes.map(parse)
  let nearest: Uint16Array | null = null

  const build = () => {
    const table = new Uint16Array(SIDE ** 3 * 2)
    for (let at = 0; at < SIDE ** 3; at++) {
      const c: Rgb = [(Math.floor(at / SIDE / SIDE) << GRAIN) + 4, ((Math.floor(at / SIDE) % SIDE) << GRAIN) + 4, ((at % SIDE) << GRAIN) + 4]
      let [one, two, e1, e2] = [0, 0, Infinity, Infinity]
      // A plain loop: it runs millions of times before the first frame shows.
      for (let i = 0; i < colours.length; i++) {
        const e = far(c, colours[i]!)
        if (e < e1) {
          two = one
          e2 = e1
          one = i
          e1 = e
        } else if (e < e2) {
          two = i
          e2 = e
        }
      }
      table[at * 2] = one
      table[at * 2 + 1] = two
    }
    return table
  }

  return (c: Rgb) => {
    nearest ??= build()
    const at = (((c[0] >> GRAIN) * SIDE + (c[1] >> GRAIN)) * SIDE + (c[2] >> GRAIN)) * 2
    return [colours[nearest[at]!]!, colours[nearest[at + 1]!]!] as const
  }
}

const fine = palette(FINE)
const coarse = palette(COARSE)

/** A flat cell's colour: the nearer or the farther of its two nearest FINE colours, by the dither at cell (x, y). */
export function snapFine(colour: Rgb, x: number, y: number) {
  const c = clamp(colour)
  const [a, b] = fine(c)
  const span = far(a, b) || 1
  const t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1]) + (c[2] - a[2]) * (b[2] - a[2])) / span
  return pack(t > BAYER[(y & 3) * 4 + (x & 3)]! ? b : a)
}

/** A two-colour cell's or a star's colour: the nearest COARSE colour. */
export const snapCoarse = (colour: Rgb) => pack(coarse(clamp(colour))[0])

/** How many foreground and background pairs the cells use. */
export function countPairs(words: Uint32Array) {
  const pairs = new Set<number>()
  for (let at = 0; at < words.length; at += 3) pairs.add(words[at + 1]! * 16777216 + words[at + 2]!)
  return pairs.size
}
