// One frame of the terminal's scene: stars, aurora curtains and a snowy ridge, as Raster cells.
// Each cell holds 2 by 2 pixels: a quadrant block whose shape and two colours fit them best.
import { fitPalette } from './terminal-colour'

type Rgb = [number, number, number]

const SKY_TOP: Rgb = [4, 6, 14]
const SKY_LOW: Rgb = [12, 20, 44]
const GREEN: Rgb = [34, 214, 140]
const VIOLET: Rgb = [128, 84, 255]
const LAND: Rgb = [8, 11, 20]
const SNOW: Rgb = [62, 70, 96]
const STAR: Rgb = [230, 236, 255]
const STARS = [0xb7, 0x2022, 0x2a]
/** How far the aurora may tint the sky, so text stays readable over it. */
const GLOW = 0.42
/** The quadrant block for each mask of foreground pixels: 1 top left, 2 top right, 4 bottom left. */
const QUADRANTS = [0x20, 0x2598, 0x259d, 0x2580, 0x2596, 0x258c, 0x259e, 0x259b]

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const pack = ([r, g, b]: Rgb) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)

/** A steady value in [0, 1) for each cell, so stars keep their places. */
function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The ridge's height in pixels at x, counted in cells, for a scene `high` pixels tall. */
export function ridge(x: number, high: number) {
  return high * (0.16 + 0.06 * Math.sin(x * 0.09) + 0.04 * Math.sin(x * 0.23 + 1.3) + 0.015 * Math.sin(x * 0.61))
}

/** How bright the aurora is at a pixel, 0 to 1, and how high up the curtain it sits. */
export function aurora(x: number, y: number, high: number, s: number) {
  const base = high * (0.45 + 0.06 * Math.sin(x * 0.05 + s * 0.25) + 0.03 * Math.sin(x * 0.13 - s * 0.4))
  const rise = (base - y) / high
  const hang = rise < 0 ? Math.exp(-((rise / 0.04) ** 2)) : Math.exp(-rise / 0.2)
  const band = clamp(0.7 + 0.5 * Math.sin(x * 0.07 + s * 0.3) * Math.sin(x * 0.021 - s * 0.17))
  const rays = 0.7 + 0.18 * Math.sin(x * 0.31 + s * 1.1 + Math.sin(x * 0.09 + s * 0.4) * 2) + 0.12 * Math.sin(x * 0.53 - s * 0.7)
  return { glow: clamp(hang * band * rays), height: clamp(rise / 0.35) }
}

/** The colour of pixel (px, py); a pixel is half a cell wide and half a cell tall. */
function pixel(px: number, py: number, high: number, s: number): Rgb {
  const x = px / 2
  const top = high - ridge(x, high)

  if (py >= top) {
    const cap = clamp((high - top - high * 0.19) / (high * 0.04))
    return mix(LAND, SNOW, cap * clamp(1 - (py - top) / 2))
  }

  const { glow, height } = aurora(x, py, high, s)
  return mix(mix(SKY_TOP, SKY_LOW, py / high), mix(GREEN, VIOLET, height), glow * GLOW)
}

/** A star's glyph and colour in a cell of open sky, or null: a font glyph stays crisper than a pixel. */
function star(x: number, y: number, rows: number, bg: Rgb, s: number): [number, Rgb] | null {
  const seed = hash(x, y)
  if (seed < 0.985 || y * 2 + 2 >= rows * 2 - ridge(x, rows * 2) || aurora(x, y * 2, rows * 2, s).glow > 0.3) return null

  const twinkle = 0.55 + 0.45 * Math.sin(s * (1 + seed * 3) + seed * 40)
  return [STARS[Math.floor(hash(y, x) * STARS.length)] ?? 0xb7, mix(bg, STAR, twinkle)]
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

  return best
}

/** The cells of one frame, `columns * rows` triplets of glyph, foreground and background, base64. */
export function frame(columns: number, rows: number, seconds: number): string {
  const words = new Uint32Array(columns * rows * 3)
  const high = rows * 2

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const quad = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => pixel(x * 2 + dx!, y * 2 + dy!, high, seconds))
      const at = (y * columns + x) * 3
      const sky = mean(quad)
      const lit = star(x, y, rows, sky, seconds)

      if (lit !== null) {
        ;[words[at], words[at + 1], words[at + 2]] = [lit[0], pack(lit[1]), pack(sky)]
        continue
      }

      const [mask, fg, bg] = fit(quad)

      words[at] = QUADRANTS[mask]!
      // A space shows its background alone, so its foreground matches and adds no pair.
      words[at + 1] = pack(mask === 0 ? bg : fg)
      words[at + 2] = pack(bg)
    }
  }

  fitPalette(words, columns)

  return new Uint8Array(words.buffer).toBase64()
}
