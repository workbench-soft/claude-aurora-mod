// The clouds: a layer with body, read at three heights so each cloud has a flat dark base
// and a crown that billows into the light, colored by the hour and drifting with the day's wind.
import { clamp, cos, dot, max, mix, sin, smoothstep, vec2, vec3 } from 'claude-code/shader'
import { DAYLIGHT, MOON_SKY, NIGHT, SUN, T, TWILIGHT } from './daylight'
import { cloud2 } from './noisetex'
import { CLOUDS, FIRE, WIND } from './weather'

/** How thick the cloud is over a point. One coarse noise pushes the rest about, so the banks tear into wisps. */
const bank = (at: vec2) => {
  const push = cloud2(vec2(at * 2.3 + 7)) - 0.5
  const torn = vec2(at + vec2(push, -push) * 0.6)

  return cloud2(vec2(torn * 1.4)) * 0.68 + cloud2(vec2(torn * 4.7)) * 0.32
}

/** Clouds with body, drifting with the day's wind: a flat dark base, a top that billows into the light. */
export const clouds = (rd: vec3, under: vec3) => {
  if (rd.y < 0.004) {
    return under
  }
  // The layer is read at a gentle slant, so a cloud near the horizon keeps its round shape and is not drawn out into a streak.
  const flat = vec2((rd.xz / (rd.y + 0.3)) * 1.6)
  const drift = vec2(vec2(cos(WIND), sin(WIND)) * T * 0.002 + vec2(3, 1))
  // Three looks through the layer, base first: each higher one is narrower, so a cloud heaps up to a crown.
  let seen = 0
  let bright = 0
  let mid = 0
  for (let i = 0; i < 3; i += 1) {
    const up = 0.15 + 0.35 * i
    const d = bank(vec2(flat + vec2(0, 0.22 * up) + drift))
    const edge = 0.93 - CLOUDS + 0.26 * up
    const part = smoothstep(edge, edge + 0.34, d) * 0.8 * (1 - seen)
    seen += part
    bright += part * up
    mid = i === 1 ? d : mid
  }
  const cover = seen * smoothstep(0.004, 0.12, rd.y) * mix(1, 0.45, NIGHT)
  // A step toward the sun, or the moon by night, tells how much cloud stands in the light's way.
  const toward = vec2(mix(vec2(SUN.xz), vec2(MOON_SKY.xz), NIGHT))
  const facing = clamp(0.5 + (mid - bank(vec2(flat + vec2(0, 0.11) + drift + toward * 0.3))) * 3, 0, 1)
  const mu = max(dot(rd, SUN), 0)
  let lit = vec3(vec3(1, 1, 1) * DAYLIGHT * 1.05 + mix(vec3(0.75, 0.35, 0.4), vec3(1, 0.55, 0.3), mu * mu) * TWILIGHT * 1.2 * FIRE)
  lit = vec3(lit + vec3(0.025, 0.035, 0.07) * NIGHT)
  // The crown and the side toward the light glow; the base and the far side turn grey-blue.
  const glow = clamp((bright / (seen + 0.001)) * 1.5 - 0.15, 0, 1) * (0.45 + 0.55 * facing)
  lit = vec3(mix(lit * vec3(0.36, 0.4, 0.52), lit * 1.2, glow))

  return vec3(mix(under, vec3(mix(under * 0.5 + lit * 0.5, lit, cover)), cover * 0.92))
}
