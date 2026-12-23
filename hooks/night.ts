// The terminal scene's night: sky, aurora, ridge and stars, drawn in the cells behind the chat.
// x counts cells across; y counts pixels down a scene `high` pixels tall.
import type { Light } from './day'

export type Rgb = [number, number, number]

const GREEN: Rgb = [34, 214, 140]
const VIOLET: Rgb = [128, 84, 255]
const MOON: Rgb = [200, 206, 222]
/** The moon's radius in pixel widths: big enough that cells show its shape. */
const MOON_RADIUS = 5
export const STAR: Rgb = [230, 236, 255]

export const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}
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

/** How much a disc of `radius` pixels and its halo cover a point, for a disc at (x, y) in cells and pixels. */
function disc(x: number, y: number, at: { x: number; y: number }, radius: number, halo: number) {
  // A pixel is half a cell each way, so it is twice as tall as it is wide.
  const d = Math.hypot((x - at.x) * 2, (y - at.y) * 2)
  return Math.max(clamp(radius + 0.5 - d), halo * Math.exp(-d / (radius * 3)))
}

/** The colour at a point, with the aurora tinting the night sky by up to `strength`. */
export function colourAt(x: number, y: number, high: number, s: number, strength: number, light: Light): Rgb {
  const top = high - ridge(x, high)

  if (y >= top) {
    const cap = clamp((high - top - high * 0.19) / (high * 0.04))
    return mix(light.land, light.snow, cap * clamp(1 - (y - top) / (high * 0.017)))
  }

  const { glow, height } = aurora(x, y, high, s)
  const sky = mix(mix(light.skyTop, light.skyLow, y / high), mix(GREEN, VIOLET, height), glow * strength * light.night)
  const sun = disc(x, y, light.sun, 4.5, 0.3) * (1 - light.night)

  return moonOver(mix(sky, light.sunColour, sun), x, y, light)
}

/** The moon over the sky: a ball lit from the side by its phase, so it shows as a crescent, a half or a full disc. */
function moonOver(sky: Rgb, x: number, y: number, light: Light): Rgb {
  const u = ((x - light.moon.x) * 2) / MOON_RADIUS
  const v = ((y - light.moon.y) * 2) / MOON_RADIUS
  const d = Math.hypot(u, v)
  const glow = 0.18 * light.moonFull ** 3 * Math.exp(-(d - 1) * 1.5)

  if (d > 1 + 0.5 / MOON_RADIUS) return mix(sky, MOON, Math.min(1, glow) * light.night)

  const turn = Math.PI * (1 - light.moonFull)
  const depth = Math.sqrt(Math.max(0, 1 - d * d))
  const lit = smooth(-0.12, 0.3, u * Math.sin(turn) * light.moonSide + depth * Math.cos(turn))
  const edge = clamp((1 - d) * MOON_RADIUS + 0.5)
  // The dark side keeps a faint earthshine, so the whole disc still reads.
  const face = mix(mix(sky, MOON, 0.1), MOON, lit)

  return mix(sky, face, edge * light.night * clamp(light.moonFull * 6))
}

/** How bright the star in cell (x, y) of a scene `rows` cells tall shines now, or null where it has none. */
export function twinkleAt(x: number, y: number, rows: number, s: number, light: Light) {
  const seed = hash(x, y)
  if (seed < 0.985 || light.night < 0.1 || y * 2 + 2 >= rows * 2 - ridge(x, rows * 2) || aurora(x, y * 2, rows * 2, s).glow > 0.3) return null
  // A star under the moon's disc gives way to it.
  if (Math.hypot((x - light.moon.x) * 2, (y * 2 - light.moon.y) * 2) < MOON_RADIUS * 1.6) return null

  return (0.55 + 0.45 * Math.sin(s * (1 + seed * 3) + seed * 40)) * light.night
}
