// The terminal scene's land: a far ridge in haze, the near ridge with snow on its tops, and pines below the snow.
// x counts cells across; y counts pixels down a scene `high` pixels tall. A pixel is twice as tall as wide.
import type { Light } from './day'
import { clamp, hash, mix } from './night'
import type { Rgb } from './night'

/** Cells between one pine's place and the next. */
const SPACING = 2.2
/** The near ridge holds snow above this share of the scene's height, and pines below it. */
const SNOW_LINE = 0.19

/** The near ridge's height in pixels at x. */
export function ridge(x: number, high: number) {
  return high * (0.16 + 0.06 * Math.sin(x * 0.09) + 0.04 * Math.sin(x * 0.23 + 1.3) + 0.015 * Math.sin(x * 0.61))
}

/** The far ridge's height in pixels at x: taller and smoother, so it shows over the near one's dips. */
export function farRidge(x: number, high: number) {
  return high * (0.27 + 0.06 * Math.sin(x * 0.04 + 2) + 0.03 * Math.sin(x * 0.15 + 0.5) + 0.012 * Math.sin(x * 0.41))
}

/** A ridge's height kept for each x: every row of a frame asks for the same columns. */
function perColumn(height: (x: number, high: number) => number) {
  let known = new Map<number, number>()
  let tall = 0

  return (x: number, high: number) => {
    if (high !== tall) [known, tall] = [new Map(), high]
    let value = known.get(x)
    if (value === undefined) known.set(x, (value = height(x, high)))
    return value
  }
}

const near = perColumn(ridge)
const distant = perColumn(farRidge)

/** The pixel row where the sky ends at x, so stars and discs stay above the land. */
export const skyline = (x: number, high: number) => high - Math.max(near(x, high), distant(x, high))

/** Whether a pine covers a point: a narrow triangle standing on the near ridge. */
function pine(x: number, y: number, high: number) {
  // No tip stands higher than this: the ground ends at the snow line and a pine is 7 units tall at most.
  if (y < high * (1 - SNOW_LINE) - 7 * (high / 60) - 1) return false

  const first = Math.floor(x / SPACING)

  for (let i = first - 1; i <= first + 1; i++) {
    const at = (i + 0.2 + 0.6 * hash(i, 3)) * SPACING
    const ground = near(at, high)
    if (hash(i, 9) < 0.2 || ground > high * SNOW_LINE) continue

    const tip = high - ground - (3 + 4 * hash(i, 5)) * (high / 60)
    if (y >= tip && Math.abs(x - at) * 2 < (y - tip) * 2 * 0.3 + 0.3) return true
  }

  return false
}

/** The land's colour at a point, or null where the sky shows. */
export function landAt(x: number, y: number, high: number, light: Light): Rgb | null {
  const top = high - near(x, high)

  if (y >= top) {
    const cap = clamp((high - top - high * SNOW_LINE) / (high * 0.04))
    return mix(light.land, light.snow, cap * clamp(1 - (y - top) / (high * 0.017)))
  }

  if (pine(x, y, high)) return mix(light.land, [2, 6, 6], 0.45)

  const far = high - distant(x, high)
  if (y < far) return null

  const haze = mix(light.skyLow, light.land, 0.5)
  const cap = clamp((high - far - high * 0.31) / (high * 0.03)) * clamp(1 - (y - far) / (high * 0.02))
  return mix(haze, mix(haze, light.snow, 0.45), cap)
}
