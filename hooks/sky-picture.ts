// The /sky pane's picture: the terminal scene in true RGBA pixels, for terminals that show pictures.
import { STAR, colourAt, mix, twinkleAt } from './night'

/** Pixels across and down one cell, near a cell's own shape. */
export const ACROSS = 6
export const DOWN = 12
/** The aurora shows fuller here, since no text sits over the picture. */
const STRENGTH = 0.75
/** An Image holds 2 MiB of pixels at most. */
const MOST_BYTES = 1_800_000

/** The picture's size in pixels for a box of cells, shrunk to fit the byte limit. */
export function pictureSize(columns: number, rows: number) {
  const shrink = Math.min(1, Math.sqrt(MOST_BYTES / (columns * ACROSS * rows * DOWN * 4)))
  return { width: Math.max(1, Math.floor(columns * ACROSS * shrink)), height: Math.max(1, Math.floor(rows * DOWN * shrink)) }
}

/** One frame for a box of `columns` by `rows` cells: RGBA pixels, base64. */
export function picture(columns: number, rows: number, seconds: number) {
  const { width, height } = pictureSize(columns, rows)
  const bytes = new Uint8Array(width * height * 4)
  const high = rows * 2

  for (let py = 0; py < height; py++) {
    const y = ((py + 0.5) / height) * rows

    for (let px = 0; px < width; px++) {
      const x = ((px + 0.5) / width) * columns
      let colour = colourAt(x, y * 2, high, seconds, STRENGTH)
      const twinkle = twinkleAt(Math.floor(x), Math.floor(y), rows, seconds)

      // A star is a soft dot at its cell's middle, about one pixel across.
      if (twinkle !== null) {
        const dx = ((x % 1) - 0.5) * ACROSS
        const dy = ((y % 1) - 0.5) * DOWN
        colour = mix(colour, STAR, twinkle * Math.exp(-(dx * dx + dy * dy) / 0.9))
      }

      const at = (py * width + px) * 4
      bytes[at] = colour[0]
      bytes[at + 1] = colour[1]
      bytes[at + 2] = colour[2]
      bytes[at + 3] = 255
    }
  }

  return { rgba: bytes.toBase64(), width, height }
}
