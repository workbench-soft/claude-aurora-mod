// The sky by time of day: night, the burning bands of dawn and dusk, the blue of
// day, the sun and its halo, the moon with its phase, and clouds the light colors.
import { buffer, cos, dot, exp, max, mix, normalize, pow, sin, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { DAYLIGHT, ELEV, MOON_SKY, NIGHT, SUN, SUN_COLOR, T, TWILIGHT } from './daylight'
import { fbm2 } from './noise'
import { CLOUDS, ECLIPSE, FIRE, MOON_FULL, MOON_SIDE, WIND } from './weather'

/** The sky's own color along a ray, with no sun disc or clouds: also the haze over far land. */
export const skyColor = (rd: vec3) => {
  const h = max(rd.y, 0)
  const mu = dot(rd, SUN)
  const night = vec3(mix(vec3(0.05, 0.08, 0.17), vec3(0.01, 0.012, 0.035), smoothstep(0, 0.6, h)) + vec3(0.02, 0.09, 0.07) * exp(-h * 12))
  const horizon = vec3(mix(vec3(0.62, 0.3, 0.38), vec3(1, 0.5, 0.16), pow(max(mu, 0), 3)))
  const dusk = vec3(mix(horizon, vec3(0.09, 0.11, 0.3), smoothstep(0, 0.5, pow(h, 0.7 * FIRE))))
  let day = vec3(mix(vec3(0.58, 0.72, 0.88), vec3(0.08, 0.24, 0.6), pow(h, 0.4)))
  day = vec3(mix(day, vec3(1, 0.93, 0.8), 0.35 * pow(max(mu, 0), 6)))
  const wn = smoothstep(-0.04, -0.22, ELEV)
  const wt = TWILIGHT * FIRE
  const wd = DAYLIGHT

  return vec3((night * wn + dusk * wt + day * wd) / (wn + wt + wd + 0.0001))
}

/** The sky straight overhead, worked out once a frame: it lights the land, the trees and the water. */
export const zenith: Buffer = buffer({ size: [1, 1], float: 16, filter: 'nearest' }, () => vec4(skyColor(vec3(0, 1, 0)), 1))
export const OVERHEAD = vec3(zenith.at(vec2(0, 0)).rgb)

/** The broad warm glow round the sun, kept apart so far haze can borrow it. */
export const halo = (rd: vec3) =>
  vec3(SUN_COLOR * pow(max(dot(rd, SUN), 0), 10) * 0.22 * (TWILIGHT * FIRE + 0.25 * DAYLIGHT) * smoothstep(-0.06, 0, ELEV))

/** The sun's disc and its bright core. */
export const sunDisc = (rd: vec3) => {
  const mu = dot(rd, SUN)

  return vec3(SUN_COLOR * (smoothstep(0.99935, 0.9997, mu) * 6 + pow(max(mu, 0), 300) * 1.2) * smoothstep(-0.06, 0, ELEV))
}

/** The moon's radius in the sky, in radians. */
const MOON_RADIUS = 0.0245

/**
 * The moon: a ball of grey rock with dark seas, lit from the side by its phase, so it runs from
 * a thin crescent to full and back to new. An eclipse turns the whole face copper red.
 * It hides the stars behind it.
 */
export const moon = (rd: vec3, under: vec3) => {
  const mu = max(dot(rd, MOON_SKY), 0)
  const dim = MOON_FULL * (1 - 0.8 * ECLIPSE) * NIGHT
  const halo = vec3(vec3(0.85, 0.88, 0.95) * (pow(mu, 80) * 0.05 + pow(mu, 1500) * 0.12) * dim)
  const right = vec3(normalize(vec3(MOON_SKY.z, 0, -MOON_SKY.x)))
  const up = vec3(MOON_SKY.y * right.z, MOON_SKY.z * right.x - MOON_SKY.x * right.z, -MOON_SKY.y * right.x)
  const p = vec2(dot(rd, right) / MOON_RADIUS, dot(rd, up) / MOON_RADIUS)
  const d = dot(p, p)
  if (d > 1 || mu <= 0) {
    return vec3(under + halo)
  }
  const n = vec3(p.x, p.y, sqrt(1 - d))
  const turn = 3.14159 * (1 - MOON_FULL)
  const lit = smoothstep(-0.05, 0.12, dot(n, vec3(sin(turn) * MOON_SIDE, 0, cos(turn))))
  const rock = mix(0.58, 1, smoothstep(0.38, 0.62, fbm2(vec2(p * 1.6 + vec2(3, 7))))) * (0.72 + 0.28 * n.z)
  const face = vec3(mix(vec3(0.02, 0.025, 0.04), vec3(0.92, 0.94, 0.98), lit) * rock)
  const red = vec3(vec3(0.62, 0.2, 0.09) * rock * (0.5 + 0.22 * p.x))

  return vec3(mix(under, mix(face, red, ECLIPSE), smoothstep(1, 0.9, d) * NIGHT) + halo)
}

/** Clouds on a high layer, drifting with the day's wind, colored by the hour. */
export const clouds = (rd: vec3, under: vec4) => {
  if (rd.y < 0.004) {
    return under
  }
  const drift = vec2(vec2(cos(WIND), sin(WIND)) * T * 0.002)
  const at = vec2(rd.xz / (rd.y + 0.08) * 0.7 + vec2(3, 1) + drift)
  const d = fbm2(vec2(at * 1.4)) * 0.65 + fbm2(vec2(at * 4.3)) * 0.35
  const cover = smoothstep(1.05 - CLOUDS, 1.27 - CLOUDS, d) * smoothstep(0.004, 0.12, rd.y) * mix(1, 0.45, NIGHT)
  const mu = max(dot(rd, SUN), 0)
  let lit = vec3(vec3(1, 1, 1) * DAYLIGHT * 1.05 + mix(vec3(0.75, 0.35, 0.4), vec3(1, 0.55, 0.3), mu * mu) * TWILIGHT * 1.2 * FIRE)
  lit = vec3(lit + vec3(0.025, 0.035, 0.07) * NIGHT)
  lit = vec3(mix(lit * 0.7, lit * 1.15, smoothstep(0.55, 0.85, d)))

  return vec4(mix(under, vec4(lit, 1), cover * 0.85))
}
