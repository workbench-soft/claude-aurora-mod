// The terminal scene's sky: aurora, stars, the sun and the moon over the land, drawn in the cells behind the chat.
// x counts cells across; y counts pixels down a scene `high` pixels tall.
import type { Light } from './day'
import { landAt, skyline } from './land'
import { MOON_RADIUS, moonOver } from './moon'
import { cloudsOver, meteorOver } from './sky-life'

export type Rgb = [number, number, number]

const GREEN: Rgb = [34, 214, 140]
const VIOLET: Rgb = [128, 84, 255]
export const STAR: Rgb = [230, 236, 255]

export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

/** A steady value in [0, 1) for each cell, so stars keep their places. */
export function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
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

/** How far a point is from (x, y), in pixel widths: a pixel is half a cell each way, so twice as tall as wide. */
const away = (x: number, y: number, at: { x: number; y: number }) => Math.hypot((x - at.x) * 2, (y - at.y) * 2)

/** Lightens a colour toward `light` by `k`, as light adds: blue sky turns paler, not purple. */
const lighten = (c: Rgb, light: Rgb, k: number): Rgb => [0, 1, 2].map(i => c[i]! + (255 - c[i]!) * (light[i]! / 255) * k) as Rgb

/** The sky with the aurora's green and violet over it. */
const tinted = (sky: Rgb, { glow, height }: { glow: number; height: number }, k: number) => mix(sky, mix(GREEN, VIOLET, height), glow * k)

/** The colour at a point, with the aurora tinting the night sky by up to `strength`. */
export function colourAt(x: number, y: number, high: number, s: number, strength: number, light: Light): Rgb {
  const land = landAt(x, y, high, light)
  if (land !== null) return land

  const base = mix(light.skyTop, light.skyLow, y / high)
  const sky = light.night > 0 ? tinted(base, aurora(x, y, high, s), strength * light.night) : base
  const day = 1 - light.night
  const d = away(x, y, light.sun)
  // A wide, faint glow as a bell, so it fades in many small steps and has no ring.
  const glowing = lighten(sky, light.sunColour, 0.16 * day * Math.exp(-((d / 30) ** 2)))
  const sun = mix(glowing, light.sunColour, clamp(4.5 + 0.5 - d) * day)
  const lit = cloudsOver(sun, x, y, high, s, light)

  return meteorOver(moonOver(lit, x, y, light), x, y, high, s, light)
}

/** How bright the star in cell (x, y) of a scene `rows` cells tall shines now, or null where it has none. */
export function twinkleAt(x: number, y: number, rows: number, s: number, light: Light) {
  const seed = hash(x, y)
  if (seed < 0.985 || light.night < 0.1 || y * 2 + 2 >= skyline(x, rows * 2) || aurora(x, y * 2, rows * 2, s).glow > 0.3) return null
  // A star under the moon's disc gives way to it.
  if (Math.hypot((x - light.moon.x) * 2, (y * 2 - light.moon.y) * 2) < MOON_RADIUS * 1.6) return null

  return (0.55 + 0.45 * Math.sin(s * (1 + seed * 3) + seed * 40)) * light.night
}
