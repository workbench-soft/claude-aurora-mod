// The sky by time of day: night, the burning bands of dawn and dusk, the blue of
// day, the sun and its halo, the moon with its phase, and clouds the light colors.
import { clamp, cos, dot, exp, max, mix, normalize, pow, sin, smoothstep, sqrt, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, ELEV, MOON_SKY, NIGHT, SUN, SUN_COLOR, T, TWILIGHT } from './daylight'
import { cloud2 } from './noisetex'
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

/** The broad warm glow round the sun, kept apart so far haze can borrow it. */
export const halo = (rd: vec3) =>
  vec3(SUN_COLOR * pow(max(dot(rd, SUN), 0), 10) * 0.22 * (TWILIGHT * FIRE + 0.25 * DAYLIGHT) * smoothstep(-0.06, 0, ELEV))

/** The sun's disc and its bright core. */
export const sunDisc = (rd: vec3) => {
  const mu = dot(rd, SUN)

  return vec3(SUN_COLOR * (smoothstep(0.99935, 0.9997, mu) * 6 + pow(max(mu, 0), 300) * 1.2) * smoothstep(-0.06, 0, ELEV))
}

/** The moon's radius: in radians at the middle of the screen. */
const MOON_RADIUS = 0.0245

/**
 * The moon: a ball of grey rock with dark seas, lit from the side by its phase, so it runs from
 * a thin crescent to full and back to new. An eclipse turns the whole face copper red.
 * It is measured on the screen, facing `ahead`, so its disc stays round away from the middle.
 * Its dark side is `sky`, the sky with the aurora in front of it, plus a trace of earthshine. Its glow spreads wide at night.
 */
export const moon = (rd: vec3, under: vec3, sky: vec3, ahead: vec3) => {
  const side = vec3(ahead.z, 0, -ahead.x)
  const near = dot(MOON_SKY, ahead)
  if (near < 0.05) {
    return under
  }
  const p = vec2((vec2(dot(rd, side), rd.y) / dot(rd, ahead) - vec2(dot(MOON_SKY, side), MOON_SKY.y) / near) / MOON_RADIUS)
  const d = dot(p, p)
  const dim = MOON_FULL * (2 - MOON_FULL) * (1 - 0.8 * ECLIPSE) * NIGHT
  const halo = vec3(vec3(0.8, 0.86, 1) * (0.2 / (1 + 0.3 * d)) * dim)
  if (d > 1.1) {
    return vec3(under + halo)
  }
  const n = vec3(p.x, p.y, sqrt(max(1 - d, 0)))
  const turn = 3.14159 * (1 - MOON_FULL)
  const lit = smoothstep(-0.12, 0.3, dot(n, vec3(sin(turn) * MOON_SIDE, 0, cos(turn))))
  const rock = mix(0.6, 1, smoothstep(0.34, 0.68, cloud2(vec2(p * 1.6 + vec2(3, 7))))) * (0.78 + 0.22 * n.z)
  const face = vec3(mix(sky + vec3(0.03, 0.035, 0.05) * rock * (1 - MOON_FULL), vec3(0.96, 0.95, 0.91) * rock, lit))
  const red = vec3(vec3(0.62, 0.2, 0.09) * rock * (0.5 + 0.22 * p.x))

  return vec3(mix(under, mix(face, red, ECLIPSE), smoothstep(1.08, 0.74, d) * NIGHT) + halo)
}

/** How thick the cloud is at a point of its layer. A second, finer noise pushes the first about, so the banks tear into wisps. */
const bank = (at: vec2) => {
  const torn = vec2(at + (vec2(cloud2(vec2(at * 2.3 + 7)), cloud2(vec2(at * 2.3 + 19))) - 0.5) * 0.7)

  return cloud2(vec2(torn * 1.4)) * 0.6 + cloud2(vec2(torn * 4.3)) * 0.28 + cloud2(vec2(at * 11)) * 0.12
}

/** Clouds on a high layer, drifting with the day's wind, colored by the hour. */
export const clouds = (rd: vec3, under: vec3) => {
  if (rd.y < 0.004) {
    return under
  }
  const drift = vec2(vec2(cos(WIND), sin(WIND)) * T * 0.002)
  const at = vec2(rd.xz / (rd.y + 0.08) * 0.7 + vec2(3, 1) + drift)
  const d = bank(at)
  // The edge thins out over a wide band: a cloud fades into the air.
  const cover = pow(smoothstep(0.93 - CLOUDS, 1.42 - CLOUDS, d), 1.4) * smoothstep(0.004, 0.12, rd.y) * mix(1, 0.45, NIGHT)
  // Light and depth: a step toward the sun, or the moon by night, tells how much cloud stands in its way.
  const toward = vec2(mix(vec2(SUN.xz), vec2(MOON_SKY.xz), NIGHT))
  const facing = clamp(0.5 + (d - bank(vec2(at + toward * 0.3))) * 3, 0, 1)
  const mu = max(dot(rd, SUN), 0)
  let lit = vec3(vec3(1, 1, 1) * DAYLIGHT * 1.05 + mix(vec3(0.75, 0.35, 0.4), vec3(1, 0.55, 0.3), mu * mu) * TWILIGHT * 1.2 * FIRE)
  lit = vec3(lit + vec3(0.025, 0.035, 0.07) * NIGHT)
  // The side toward the light glows, the far side and the thick underside turn grey-blue.
  lit = vec3(mix(lit * vec3(0.42, 0.46, 0.56), lit * 1.18, facing * mix(1, 0.7, smoothstep(0.6, 1, d))))

  return vec3(mix(under, vec3(mix(under * 0.5 + lit * 0.5, lit, cover)), cover * 0.9))
}
