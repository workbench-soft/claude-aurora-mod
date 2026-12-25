// Fits a cell's 4 pixels to a quadrant block: the shape and the two colours with the least error.
import type { Rgb } from './night'

const SKY_TOP: Rgb = [4, 6, 14]
/** Below this error a cell stays one flat colour: a split there only flips shape between frames, and its coarse colours show. */
const FLAT = 1500

/** The mean colour of the pixels in `mask`. Plain loops here and below: they run for each cell of 8 frames a second. */
export function mean(quad: Rgb[], mask = 15): Rgb {
  let [r, g, b, n] = [0, 0, 0, 0]
  for (let i = 0; i < 4; i++) {
    if (!(mask & (1 << i))) continue
    const p = quad[i]!
    r += p[0]
    g += p[1]
    b += p[2]
    n++
  }
  const k = 1 / n
  return [r * k, g * k, b * k]
}

/** The squared error of drawing the pixels in `mask` with one colour. */
function error(quad: Rgb[], c: Rgb, mask = 15) {
  let sum = 0
  for (let i = 0; i < 4; i++) {
    if (!(mask & (1 << i))) continue
    const p = quad[i]!
    sum += (p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2 + (p[2] - c[2]) ** 2
  }
  return sum
}

/** The quadrant mask, foreground and background that draw 4 pixels with the least error. */
export function fit(quad: Rgb[], flat: Rgb): [number, Rgb, Rgb] {
  let best: [number, Rgb, Rgb] = [0, SKY_TOP, flat]
  let least = error(quad, flat)
  if (least < FLAT) return best

  for (let mask = 1; mask < 8; mask++) {
    const fg = mean(quad, mask)
    const bg = mean(quad, 15 - mask)
    const cost = error(quad, fg, mask) + error(quad, bg, 15 - mask)
    if (cost < least) {
      least = cost
      best = [mask, fg, bg]
    }
  }

  // The glyph takes the fewer pixels: next to text a terminal shows a cell's background alone.
  const [mask, fg, bg] = best
  return mask === 7 ? [8, bg, fg] : best
}
