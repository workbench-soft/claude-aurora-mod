// Two more kinds of cloud: cirrus, thin streaks high in the sky, and lens clouds,
// smooth caps stacked on a summit like the roofs of a pagoda, on some days.
import { abs, clamp, min, mix, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, T, TWILIGHT } from './daylight'
import { fbm2, noise1 } from './noise'
import { CIRRUS, FIRE, LENS } from './weather'

/** The two summits in the frame of the summit clouds' sheet (`veil`): fixed in the world, so the clouds stay on them. */
export const CAP_LEFT = vec2(-0.363, 0.564)
export const CAP_RIGHT = vec2(0.198, 0.529)

/** The light on a cloud by the hour: white by day, fire at dawn and dusk, dim blue at night. */
export const LIGHT = vec3(vec3(1) * DAYLIGHT + vec3(0.95, 0.5, 0.33) * TWILIGHT * 1.2 * FIRE + vec3(0.03, 0.04, 0.08) * NIGHT)

/** Cirrus: long thin streaks, all combed one way by the high wind. */
export const cirrus = (rd: vec3, under: vec4) => {
  if (rd.y < 0.02) {
    return under
  }
  const at = vec2(rd.xz / (rd.y + 0.15))
  const along = vec2(at.x * 0.8 + at.y * 0.6, at.y * 0.8 - at.x * 0.6)
  const streak = fbm2(vec2(along.x * 0.35 + T * 0.002, along.y * 2.6)) * 0.7 + fbm2(vec2(along.x * 1.2, along.y * 7)) * 0.3
  const cover = smoothstep(0.78 - 0.3 * CIRRUS, 1.02 - 0.3 * CIRRUS, streak) * smoothstep(0.02, 0.25, rd.y)

  return vec4(mix(under, vec4(LIGHT, 1), cover * 0.5))
}

/** One summit's stack: four lenses, the widest at the bottom, each with wispy rims and a shaded underside. */
const stack = (under: vec4, haze: vec3, x: number, Y: number, summit: vec2, seed: number) => {
  let col = vec4(under)
  for (let i = 0; i < 4; i += 1) {
    const wisp = fbm2(vec2(x * 7 + seed + i * 3 - T * 0.005, Y * 30))
    const wide = 0.15 - 0.027 * i + 0.02 * sin(T * 0.01 + i * 2 + seed)
    const dx = (x - summit.x - 0.012 * i - 0.01 * sin(T * 0.025 + seed + i)) / wide
    const dy = (Y - summit.y + 0.012 - 0.024 * i) / (0.0085 + 0.003 * noise1(x * 6 + i * 5 + seed + T * 0.005))
    const down = dy > 0 ? dy : dy * 1.8
    const cover = smoothstep(1, 0.25, dx * dx + down * down + (wisp - 0.5) * 0.5)
    const shade = vec3(mix(mix(haze * 0.8, LIGHT * 0.6, 0.5), LIGHT * 1.15, clamp(0.05 + 0.5 * dy + wisp, 0, 1)))
    col = vec4(mix(col, vec4(shade, 1), cover * 0.9 * LENS))
  }

  return col
}

/** The lens clouds on both summits, in the sheet's frame. */
export const lensClouds = (under: vec4, haze: vec3, x: number, Y: number) => {
  if (Y < 0.3 || Y > 0.9 || min(abs(Y - CAP_LEFT.y), abs(Y - CAP_RIGHT.y)) > 0.16) {
    return under
  }

  return stack(stack(under, haze, x, Y, CAP_LEFT, 1.7), haze, x, Y, CAP_RIGHT, 4.1)
}
