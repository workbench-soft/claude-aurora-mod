// Lights the land every frame from what `relief` stored: the sun by the hour,
// the moon and the aurora by night, snow and meadows by the season, haze and fog by distance.
import { clamp, dot, exp, max, mix, pow, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { DAYLIGHT, ELEV, MOON, NIGHT, SUN, SUN_COLOR } from './daylight'
import { fogAt, fogTint } from './fog'
import { forestFloor } from './forest'
import { cloud2 } from './noisetex'
import { depthOf, relief, surface } from './relief'
import { sunOn } from './shadows'
import { AURORA_SEASON, AUTUMN_GOLD, GREEN, SNOWLINE } from './seasons'
import { WATER } from '../shader/terrain'
import { EYE } from './terrain'
import { AURORA_POWER } from './weather'

const coverAt = (uv: vec2) => vec4(relief.sample(uv)).z

/** rgb the lit land, a how much of the pixel it covers. `sky` is the sky behind it, for the haze. */
export const shadeLand = (uv: vec2, rd: vec3, sky: vec3, skyAbove: vec3) => {
  const r = vec4(relief.sample(uv))
  const s = vec4(surface.sample(uv))
  const t = depthOf(r)
  const nx = s.x * 2 - 1
  const nz = s.y * 2 - 1
  const n = vec3(nx, sqrt(max(1 - nx * nx - nz * nz, 0)), nz)
  const pos = vec3(EYE + rd * t)
  const height = pos.y
  const grain = s.z
  // Snow above the season's snowline, on the slopes gentle enough to hold it.
  const snow = smoothstep(0.42, 0.66, n.y + 0.22 * (grain - 0.5)) * smoothstep(SNOWLINE, SNOWLINE + 0.6, height + 0.5 * (grain - 0.5))
  const rock = vec3(mix(vec3(0.06, 0.055, 0.05), vec3(0.2, 0.17, 0.15), cloud2(vec2(pos.x * 9, pos.y * 30))) * mix(0.55, 1, smoothstep(0.3, 0.8, n.y)))
  let meadow = vec3(mix(vec3(0.06, 0.05, 0.035), vec3(0.05, 0.1, 0.025), GREEN))
  meadow = vec3(mix(meadow, vec3(0.14, 0.085, 0.03), AUTUMN_GOLD))
  let albedo = vec3(mix(rock, meadow, smoothstep(0.72, 0.88, n.y) * smoothstep(1.7, 1.1, height)))
  albedo = vec3(forestFloor(albedo, height, n.y, grain))
  // The forest, its crowns fading to an even dark green with distance; larches turn gold in autumn.
  const far = smoothstep(10, 30, t)
  const crown = r.w
  const tree = s.w * mix(crown, 0.75, far)
  const pine = vec3(mix(vec3(0.008, 0.022, 0.014), vec3(0.17, 0.08, 0.02), AUTUMN_GOLD * smoothstep(0.55, 0.65, grain)))
  albedo = vec3(mix(albedo, pine, tree) * (1 - 0.45 * s.w * (1 - crown) * (1 - far) * (1 - snow)))
  albedo = vec3(mix(albedo, vec3(0.92, 0.95, 1), snow * (1 - 0.7 * tree * crown)))
  // The sun reaches a point once it clears the ridges around it: the peaks cast their shadows.
  const lit = sunOn(uv) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * clamp(dot(n, SUN), 0, 1) * lit * 3.4 * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  const ambient = vec3(pow(skyAbove, vec3(2.2)) * (0.5 + 0.5 * n.y) * 1.2)
  let col = vec3(albedo * (sun + ambient))
  col = vec3(col + albedo * vec3(0.62, 0.7, 0.92) * 0.9 * clamp(dot(n, MOON), 0, 1) * NIGHT)
  col = vec3(col + albedo * vec3(0.04, 0.13, 0.11) * (0.4 + 0.6 * n.y) * NIGHT * mix(0.3, 1, AURORA_POWER) * AURORA_SEASON)
  // Alpenglow: the pink on high snow just as the sun goes down or comes up.
  col = vec3(col + vec3(1, 0.45, 0.5) * snow * 0.6 * exp(-pow((ELEV + 0.01) / 0.05, 2)) * smoothstep(2, 3.4, height))
  col = vec3(col * mix(0.8, 1, smoothstep(2, 18, t)))
  col = vec3(pow(vec3(1 - exp(vec3(col * -mix(1.5, 1.25, DAYLIGHT)))), vec3(0.4545)))
  // The lake and the rivers lie level at the water's height: dark water that mirrors the sky, more so at a glancing look.
  const wet = smoothstep(WATER + 0.012, WATER + 0.003, height)
  const glance = 0.25 + 0.65 * pow(1 - clamp(-rd.y * 6, 0, 1), 3)
  col = vec3(mix(col, mix(vec3(0.015, 0.03, 0.04), skyColor(vec3(rd.x, -rd.y, rd.z)), glance), wet))
  // Haze in the sky's own color, so far slopes melt into it; fog in the valleys on foggy days.
  col = vec3(mix(col, sky, 1 - exp(-mix(0.04, 0.03, DAYLIGHT) * t)))
  // A thin veil of mist on the lower slopes of the range softens it.
  col = vec3(mix(col, sky, mix(0.42, 0.3, DAYLIGHT) * smoothstep(2.8, 0.9, height) * smoothstep(6, 16, t)))
  col = vec3(mix(col, fogTint(sky), fogAt(height, t, pos.xz)))

  // The land ends behind the front range, its low ground first: past it the far ranges show.
  const low = smoothstep(21, 29, t) * smoothstep(1.5, 0.7, height)

  // Four samples around the pixel smooth the ridgeline where the GPU does not.
  const d = vec2(0.6 / size.x, 0.6 / size.y)
  const edge = 0.25 * (coverAt(vec2(uv + d)) + coverAt(vec2(uv - d)) + coverAt(vec2(uv + vec2(d.x, -d.y))) + coverAt(vec2(uv + vec2(-d.x, d.y))))

  return vec4(col, mix(r.z, edge, 0.75) * (1 - smoothstep(30, 38, t)) * (1 - low))
}
