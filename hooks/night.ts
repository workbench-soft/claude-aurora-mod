// The terminal scene's night: sky, aurora, ridge and stars, shared by the cells behind the chat and the /sky picture.
// x counts cells across; y counts pixels down a scene `high` pixels tall.
export type Rgb = [number, number, number]

const SKY_TOP: Rgb = [4, 6, 14]
const SKY_LOW: Rgb = [12, 20, 44]
const GREEN: Rgb = [34, 214, 140]
const VIOLET: Rgb = [128, 84, 255]
const LAND: Rgb = [8, 11, 20]
const SNOW: Rgb = [62, 70, 96]
export const STAR: Rgb = [230, 236, 255]

export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** A steady value in [0, 1) for each cell, so stars keep their places. */
export function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** The ridge's height in pixels at x. */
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

/** The colour at a point, with the aurora tinting the sky by up to `strength`. */
export function colourAt(x: number, y: number, high: number, s: number, strength: number): Rgb {
  const top = high - ridge(x, high)

  if (y >= top) {
    const cap = clamp((high - top - high * 0.19) / (high * 0.04))
    return mix(LAND, SNOW, cap * clamp(1 - (y - top) / (high * 0.017)))
  }

  const { glow, height } = aurora(x, y, high, s)
  return mix(mix(SKY_TOP, SKY_LOW, y / high), mix(GREEN, VIOLET, height), glow * strength)
}

/** How bright the star in cell (x, y) of a scene `rows` cells tall shines now, or null where it has none. */
export function twinkleAt(x: number, y: number, rows: number, s: number) {
  const seed = hash(x, y)
  if (seed < 0.985 || y * 2 + 2 >= rows * 2 - ridge(x, rows * 2) || aurora(x, y * 2, rows * 2, s).glow > 0.3) return null

  return 0.55 + 0.45 * Math.sin(s * (1 + seed * 3) + seed * 40)
}
