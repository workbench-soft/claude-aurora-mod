// One frame of the terminal's scene: stars, aurora curtains and a snowy ridge, as Raster cells.
// Each cell holds 2 by 2 pixels: a quadrant block whose shape and two colours fit them best.
import { snapCoarse, snapFine } from './terminal-colour'
import { STAR, colourAt, hash, mix, twinkleAt } from './night'
import { lightAt } from './day'
import type { Light } from './day'
import type { Rgb } from './night'

const SKY_TOP: Rgb = [4, 6, 14]
const STARS = [0xb7, 0x2022, 0x2a]
/** How far the aurora may tint the sky, so text stays readable over it. */
const GLOW = 0.42
/** The quadrant block for each mask of foreground pixels: 1 top left, 2 top right, 4 bottom left, 8 bottom right. */
const QUADRANTS = [0x20, 0x2598, 0x259d, 0x2580, 0x2596, 0x258c, 0x259e, 0x259b, 0x2597, 0x259a, 0x2590, 0x259c, 0x2584, 0x2599, 0x259f, 0x2588]
/** Below this error a cell stays one flat colour: a split there only flips shape between frames, and its coarse colours show. */
const FLAT = 1500

/** The colour of pixel (px, py); a pixel is half a cell wide and half a cell tall. */
const pixel = (px: number, py: number, high: number, s: number, light: Light) => colourAt(px / 2, py, high, s, GLOW, light)

/** A star's glyph and colour in a cell of open sky, or null: a font glyph stays crisper than a pixel. */
function star(x: number, y: number, rows: number, bg: Rgb, s: number, light: Light): [number, Rgb] | null {
  const twinkle = twinkleAt(x, y, rows, s, light)
  return twinkle === null ? null : [STARS[Math.floor(hash(y, x) * STARS.length)] ?? 0xb7, mix(bg, STAR, twinkle)]
}

const mean = (pixels: Rgb[]): Rgb => mix([0, 0, 0], pixels.reduce((a, p) => [a[0] + p[0], a[1] + p[1], a[2] + p[2]], [0, 0, 0]), 1 / pixels.length)
const error = (pixels: Rgb[], c: Rgb) => pixels.reduce((sum, p) => sum + (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2, 0)

/** The quadrant mask, foreground and background that draw 4 pixels with the least error. */
function fit(quad: Rgb[]): [number, Rgb, Rgb] {
  let best: [number, Rgb, Rgb] = [0, SKY_TOP, mean(quad)]
  let least = error(quad, best[2])

  for (let mask = 1; mask < 8; mask++) {
    const on = quad.filter((_, i) => mask & (1 << i))
    const off = quad.filter((_, i) => !(mask & (1 << i)))
    const fg = mean(on)
    const bg = mean(off)
    const cost = error(on, fg) + error(off, bg)
    if (cost < least) [least, best] = [cost, [mask, fg, bg]]
  }

  if (error(quad, mean(quad)) < FLAT) return [0, SKY_TOP, mean(quad)]

  // The glyph takes the fewer pixels: next to text a terminal shows a cell's background alone.
  const [mask, fg, bg] = best
  return mask === 7 ? [8, bg, fg] : best
}

/** The cells of one frame, `seconds` after the first draw: `columns * rows` triplets of glyph, foreground and background, base64. */
export function frame(columns: number, rows: number, seconds: number): string {
  const words = new Uint32Array(columns * rows * 3)
  const high = rows * 2
  const light = lightAt(seconds, columns, high)

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const quad = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => pixel(x * 2 + dx!, y * 2 + dy!, high, seconds, light))
      const at = (y * columns + x) * 3
      const sky = mean(quad)
      const lit = star(x, y, rows, sky, seconds, light)

      if (lit !== null) {
        ;[words[at], words[at + 1], words[at + 2]] = [lit[0], snapCoarse(lit[1]), snapCoarse(sky)]
        continue
      }

      const [mask, fg, bg] = fit(quad)

      // A flat cell's foreground matches its background, so the pair is the colour with itself.
      const back = mask === 0 ? snapFine(bg, x, y) : snapCoarse(bg)
      words[at] = QUADRANTS[mask]!
      words[at + 1] = mask === 0 ? back : snapCoarse(fg)
      words[at + 2] = back
    }
  }

  return new Uint8Array(words.buffer).toBase64()
}
