// The terminal scene's clock, as shader/daylight.ts runs the desktop's: a day every 5 minutes.
// Its colours stay dim and soft, so the chat's light text stays readable and no change of light jumps out.
type Rgb = [number, number, number]

export const DAY = 300
/** Where in the day the first draw falls: 0.8 is the end of dusk, so the aurora shows for about 2 minutes. */
export const DAY_START = 0.8
/** Days into the moon's 8 day cycle at the first draw: a waxing crescent. Half a day off, so no night falls on new moon. */
const MOON_START = 1.5

const NIGHT_TOP: Rgb = [4, 6, 14]
const NIGHT_LOW: Rgb = [12, 20, 44]
const DAY_TOP: Rgb = [30, 46, 74]
const DAY_LOW: Rgb = [58, 76, 104]
const DUSK_TOP: Rgb = [34, 30, 56]
const DUSK_LOW: Rgb = [92, 64, 70]
const NIGHT_LAND: Rgb = [8, 11, 20]
const DAY_LAND: Rgb = [16, 30, 30]
const NIGHT_SNOW: Rgb = [62, 70, 96]
const DAY_SNOW: Rgb = [96, 104, 120]

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (from: number, to: number, v: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

export type Light = {
  /** The scene's width in cells. */
  columns: number
  /** 0 is midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset. */
  phase: number
  night: number
  daylight: number
  dusk: number
  /** Where the discs sit: x in cells, y in pixels down the scene. Below the ridge they are hidden. */
  sun: { x: number; y: number }
  moon: { x: number; y: number }
  /** 0 new, 1 full, over 8 days, from a waxing crescent on the first night; lit from the right (1) while it waxes, the left (-1) while it wanes. */
  moonFull: number
  moonSide: number
  sunColour: Rgb
  skyTop: Rgb
  skyLow: Rgb
  land: Rgb
  snow: Rgb
}

/** The light `seconds` after the first draw, for a scene `columns` cells wide and `high` pixels tall. */
export function lightAt(seconds: number, columns: number, high: number): Light {
  const phase = (((seconds / DAY + DAY_START) % 1) + 1) % 1
  // Shifted from the desktop's, whose first night is a new moon: here the first night shows a crescent and none goes dark.
  const cycle = ((((Math.floor(seconds / DAY + DAY_START) + MOON_START) / 8) % 1) + 1) % 1
  const turn = 2 * Math.PI * (phase - 0.25)
  const elevation = Math.sin(turn) * 0.62
  const night = smooth(0.02, -0.16, elevation)
  const daylight = smooth(-0.02, 0.4, elevation)
  const dusk = Math.exp(-(((elevation + 0.02) / 0.2) ** 2))

  // The sun rises over the right, crosses at noon and sets on the left. The moon takes the opposite path.
  return {
    columns,
    phase,
    night,
    daylight,
    dusk,
    sun: { x: columns * (0.5 + 0.42 * Math.cos(turn)), y: high * (0.62 - 0.5 * Math.sin(turn)) },
    moon: { x: columns * (0.5 - 0.42 * Math.cos(turn)), y: high * (0.62 + 0.5 * Math.sin(turn)) },
    moonFull: 1 - Math.abs(2 * cycle - 1),
    moonSide: cycle < 0.5 ? 1 : -1,
    sunColour: mix([236, 150, 104], [246, 230, 200], daylight),
    skyTop: mix(mix(NIGHT_TOP, DAY_TOP, daylight), DUSK_TOP, dusk * 0.5),
    skyLow: mix(mix(NIGHT_LOW, DAY_LOW, daylight), DUSK_LOW, dusk * 0.6),
    land: mix(NIGHT_LAND, DAY_LAND, daylight),
    snow: mix(NIGHT_SNOW, DAY_SNOW, daylight),
  }
}
