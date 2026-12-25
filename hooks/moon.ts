// The terminal scene's moon: a ball of grey rock with dark seas, lit from the side by its phase.
import type { Light } from './day'
import { clamp, mix } from './night'
import type { Rgb } from './night'

const MOON: Rgb = [200, 206, 222]
/** The moon's radius in pixel widths: big enough that cells show its shape. */
export const MOON_RADIUS = 5
/** The seas: where each sits on the face, from -1 to 1 across and down, and how wide it is. */
const SEAS = [
  { u: -0.32, v: -0.28, r: 0.36 },
  { u: 0.28, v: -0.12, r: 0.3 },
  { u: 0.02, v: 0.38, r: 0.26 },
]

const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** How dark the seas make the rock at a point of the face, 0 to 1. */
const seas = (u: number, v: number) => Math.max(...SEAS.map(sea => smooth(sea.r, sea.r * 0.4, Math.hypot(u - sea.u, v - sea.v))))

/** The moon over the sky: so it shows as a crescent, a half or a full disc, its seas darker than the rest. */
export function moonOver(sky: Rgb, x: number, y: number, light: Light): Rgb {
  if (light.night <= 0) return sky

  // A pixel is half a cell each way, so it is twice as tall as it is wide.
  const u = ((x - light.moon.x) * 2) / MOON_RADIUS
  const v = ((y - light.moon.y) * 2) / MOON_RADIUS
  const d = Math.hypot(u, v)
  const glow = 0.18 * light.moonFull ** 3 * Math.exp(-(d - 1) * 1.5)

  if (d > 1 + 0.5 / MOON_RADIUS) return mix(sky, MOON, Math.min(1, glow) * light.night)

  const turn = Math.PI * (1 - light.moonFull)
  const depth = Math.sqrt(Math.max(0, 1 - d * d))
  const lit = smooth(-0.12, 0.3, u * Math.sin(turn) * light.moonSide + depth * Math.cos(turn))
  const edge = clamp((1 - d) * MOON_RADIUS + 0.5)
  const rock = mix(MOON, [120, 126, 146], seas(u, v) * 0.75)
  // The dark side keeps a faint earthshine, so the whole disc still reads.
  const face = mix(mix(sky, rock, 0.1), rock, lit)

  return mix(sky, face, edge * light.night * clamp(light.moonFull * 6))
}
