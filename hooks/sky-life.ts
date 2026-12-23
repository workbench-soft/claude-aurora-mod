// Life in the terminal scene's sky: a shooting star now and then by night, slow dim clouds by day.
// x counts cells across; y counts pixels down a scene `high` pixels tall. A pixel is twice as tall as wide.
import type { Light } from './day'
import { clamp, hash, mix } from './night'
import type { Rgb } from './night'

/** A shooting star may fall once in each window of this many seconds, in about half of them. */
const WINDOW = 6
/** How long one takes to cross, in seconds. */
const FALL = 0.9
const TRAIL = 14
const METEOR: Rgb = [236, 240, 255]
const CLOUD: Rgb = [112, 120, 140]
const DUSK_CLOUD: Rgb = [130, 96, 100]

/** A shooting star over the night sky: a bright head with a fading trail. */
export function meteorOver(sky: Rgb, x: number, y: number, high: number, s: number, light: Light): Rgb {
  const window = Math.floor(s / WINDOW)
  const t = (s - window * WINDOW) / FALL
  if (light.night < 0.5 || hash(window, 7) < 0.5 || t > 1) return sky

  // In pixel widths: it starts in the upper sky and falls down and to the left.
  const start = { x: (0.25 + 0.7 * hash(window, 11)) * light.columns * 2, y: (0.05 + 0.25 * hash(window, 13)) * high * 2 }
  const length = light.columns * 2 * 0.25
  const head = { x: start.x - t * length * 0.9, y: start.y + t * length * 0.45 }
  const along = { x: -0.894, y: 0.447 }
  const dx = x * 2 - head.x
  const dy = y * 2 - head.y
  const back = -(dx * along.x + dy * along.y)
  const side = dx * along.y - dy * along.x
  if (back < -1 || back > TRAIL) return sky

  const bright = (1 - back / TRAIL) * Math.exp(-(side * side) / 1.2) * Math.sin(Math.PI * t)
  return mix(sky, METEOR, clamp(bright) * light.night)
}

/** Slow clouds in the upper sky by day, warm at dawn and dusk, and gone at night. */
export function cloudsOver(sky: Rgb, x: number, y: number, high: number, s: number, light: Light): Rgb {
  const show = clamp(light.daylight + light.dusk * 0.7)
  if (show <= 0) return sky

  const v = y / high
  const n =
    0.5 * Math.sin(x * 0.11 + s * 0.05 + Math.sin(v * 9) * 2) +
    0.3 * Math.sin(x * 0.23 - s * 0.03 + v * 14) +
    0.4 * Math.sin(x * 0.05 + v * 20 + s * 0.02)
  const band = Math.exp(-(((v - 0.3) / 0.14) ** 2))
  // A slow ramp, so a cloud's edge fades over several cells.
  const ramp = clamp((n - 0.2) / 0.8)
  const cover = ramp * ramp * (3 - 2 * ramp) * band

  return mix(sky, mix(CLOUD, DUSK_CLOUD, light.dusk), cover * 0.25 * show)
}
