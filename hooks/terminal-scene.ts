// One frame of the terminal's scene: stars, aurora curtains and a snowy ridge, as Raster cells.
type Rgb = [number, number, number]

const SKY_TOP: Rgb = [4, 6, 14]
const SKY_LOW: Rgb = [12, 20, 44]
const GREEN: Rgb = [34, 214, 140]
const VIOLET: Rgb = [128, 84, 255]
const LAND: Rgb = [8, 11, 20]
const SNOW: Rgb = [58, 66, 90]
/** How far the aurora may tint the sky, so text stays readable over it. */
const GLOW = 0.42
const SPACE = 0x20
const STARS = [0xb7, 0x2022, 0x2a]

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
const pack = ([r, g, b]: Rgb) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)

/** A steady value in [0, 1) for each cell, so stars keep their places. */
function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The ridge's height in rows at column x. */
export function ridge(x: number, rows: number) {
  return rows * (0.16 + 0.06 * Math.sin(x * 0.09) + 0.04 * Math.sin(x * 0.23 + 1.3) + 0.015 * Math.sin(x * 0.61))
}

/** How bright the aurora is at a cell, 0 to 1. */
export function aurora(x: number, y: number, rows: number, s: number) {
  const base = rows * (0.45 + 0.06 * Math.sin(x * 0.05 + s * 0.25) + 0.03 * Math.sin(x * 0.13 - s * 0.4))
  const rise = base - y
  const hang = rise < 0 ? Math.exp(rise * 1.2) : Math.exp(-rise / (rows * 0.2))
  const band = clamp(0.5 + 0.5 * Math.sin(x * 0.07 + s * 0.3) * Math.sin(x * 0.021 - s * 0.17) + 0.2)
  const rays = 0.65 + 0.35 * Math.sin(x * 0.9 + s * 1.7 + Math.sin(x * 0.3 + s * 0.5) * 2)
  return { glow: clamp(hang * band * rays), height: clamp(rise / (rows * 0.35)) }
}

/** The cells of one frame, `columns * rows` triplets of glyph, foreground and background, base64. */
export function frame(columns: number, rows: number, seconds: number): string {
  const words = new Uint32Array(columns * rows * 3)

  for (let x = 0; x < columns; x++) {
    const top = rows - ridge(x, rows)

    for (let y = 0; y < rows; y++) {
      const at = (y * columns + x) * 3
      let glyph = SPACE
      let fg: Rgb = SKY_TOP
      let bg: Rgb

      if (y >= top) {
        bg = y < top + 1 && rows - top > rows * 0.2 ? SNOW : LAND
      } else {
        const { glow, height } = aurora(x, y, rows, seconds)
        bg = mix(mix(SKY_TOP, SKY_LOW, y / rows), mix(GREEN, VIOLET, height), glow * GLOW)
        const star = hash(x, y)

        if (star > 0.985 && glow < 0.3) {
          const twinkle = 0.55 + 0.45 * Math.sin(seconds * (1 + star * 3) + star * 40)
          glyph = STARS[Math.floor(hash(y, x) * STARS.length)] ?? SPACE
          fg = mix(bg, [230, 236, 255], twinkle)
        }
      }

      words[at] = glyph
      words[at + 1] = pack(fg)
      words[at + 2] = pack(bg)
    }
  }

  return new Uint8Array(words.buffer).toBase64()
}
