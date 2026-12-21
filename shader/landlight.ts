// Lights the land every frame where `land` found it, with the ground `atlas` mapped: the sun by the hour,
// the moon and the aurora by night, snow and meadows by the season, haze and fog by distance.
import { abs, clamp, dot, exp, length, max, mix, normalize, pow, sign, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, MOON, NIGHT, SUN, SUN_COLOR } from './daylight'
import { lie } from './atlas'
import { banks, fogAt, fogTint } from './fog'
import { EYE } from './flight'
import { canopy, forestFloor } from './forest'
import { land, lay } from './land'
import { fbm2, noised } from './noise'
import { AURORA_SEASON, AUTUMN_GOLD, GREEN, SNOWLINE } from './seasons'
import { wetted } from './water'
import { AURORA_POWER } from './weather'

/** rgb the lit land, a how much of the pixel it covers. `ray` is the lens ray, `sky` the sky behind, for the haze. */
export const shadeLand = (uv: vec2, ray: vec3, sky: vec3, skyAbove: vec3) => {
  const found = vec4(land.sample(uv))
  if (found.y <= 0) {
    return vec4(0)
  }
  const pos = vec3(EYE + ray * (found.x / 1.5))
  const t = (found.x * length(ray)) / 1.5
  const height = pos.y
  const ground = vec4(lie(vec4(lay.sample(uv))))
  // Close to a rock face the atlas is too coarse, so two fine ridged octaves crease the normal there.
  const fine = vec3(noised(vec2(pos.xz * 8.3 + 3)))
  const finer = vec3(noised(vec2(pos.xz * 19 + 7)))
  const crease = vec2((1 - abs(fine.x)) * sign(fine.x) * fine.yz * 0.1 + (1 - abs(finer.x)) * sign(finer.x) * finer.yz * 0.045)
  const n = vec3(normalize(ground.xyz + vec3(crease.x, 0, crease.y) * (1 - smoothstep(3, 11, t)) * smoothstep(0.97, 0.7, ground.y)))
  const grain = fbm2(vec2(pos.xz * 5))
  // Snow above the season's snowline, on the slopes gentle enough to hold it.
  const snow = smoothstep(0.42, 0.66, n.y + 0.22 * (grain - 0.5)) * smoothstep(SNOWLINE, SNOWLINE + 0.6, height + 0.5 * (grain - 0.5))
  const rock = vec3(mix(vec3(0.06, 0.055, 0.05), vec3(0.2, 0.17, 0.15), fbm2(vec2(pos.x * 9, pos.y * 30))) * mix(0.55, 1, smoothstep(0.3, 0.8, n.y)))
  let meadow = vec3(mix(vec3(0.06, 0.05, 0.035), vec3(0.05, 0.1, 0.025), GREEN))
  meadow = vec3(mix(meadow, vec3(0.14, 0.085, 0.03), AUTUMN_GOLD))
  let albedo = vec3(mix(rock, meadow, smoothstep(0.72, 0.88, n.y) * smoothstep(1.7, 1.1, height)))
  albedo = vec3(forestFloor(albedo, height, n.y, grain))
  // The forest, its crowns fading to an even dark green with distance; larches turn gold in autumn.
  const far = smoothstep(10, 30, t)
  const crown = canopy(pos.xz)
  const forest = max(ground.w, 0)
  const tree = forest * mix(crown, 0.75, far)
  const pine = vec3(mix(vec3(0.008, 0.022, 0.014), vec3(0.17, 0.08, 0.02), AUTUMN_GOLD * smoothstep(0.55, 0.65, grain)))
  albedo = vec3(mix(albedo, pine, tree) * (1 - 0.45 * forest * (1 - crown) * (1 - far) * (1 - snow)))
  albedo = vec3(mix(albedo, vec3(0.92, 0.95, 1), snow * (1 - 0.7 * tree * crown)))
  // A low sun lights only the heights: the line of light climbs down as it rises.
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, height) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * clamp(dot(n, SUN), 0, 1) * lit * 3.4 * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  const ambient = vec3(pow(skyAbove, vec3(2.2)) * (0.5 + 0.5 * n.y) * 1.2)
  let col = vec3(albedo * (sun + ambient))
  col = vec3(col + albedo * vec3(0.62, 0.7, 0.92) * 0.9 * clamp(dot(n, MOON), 0, 1) * NIGHT)
  col = vec3(col + albedo * vec3(0.04, 0.13, 0.11) * (0.4 + 0.6 * n.y) * NIGHT * mix(0.3, 1, AURORA_POWER) * AURORA_SEASON)
  // Alpenglow: the pink on high snow just as the sun goes down or comes up.
  col = vec3(col + vec3(1, 0.45, 0.5) * snow * 0.6 * exp(-pow((ELEV + 0.01) / 0.05, 2)) * smoothstep(2, 3.4, height))
  col = vec3(col * mix(0.8, 1, smoothstep(2, 18, t)))
  col = vec3(wetted(vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545))), uv))
  // Haze in the sky's own color, so far slopes melt into it; fog in the valleys on foggy days.
  col = vec3(mix(col, sky, 1 - exp(-0.028 * t)))
  // A thin veil of mist on the lower slopes of the range softens it.
  col = vec3(mix(col, sky, 0.3 * smoothstep(2.6, 0.9, height) * smoothstep(7, 18, t)))
  col = vec3(mix(col, fogTint(sky), fogAt(height, t, banks.sample(uv).x)))

  // The land ends behind the front range, its low ground first: past it the far ranges show.
  const low = smoothstep(21, 29, t) * smoothstep(1.5, 0.7, height)

  return vec4(col, found.y * (1 - smoothstep(30, 38, t)) * (1 - low))
}
