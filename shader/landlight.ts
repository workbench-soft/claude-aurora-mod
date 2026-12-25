// Lights the land every frame where `land` found it, with the surface `rockmap` worked out: the sun by the hour,
// the moon and the aurora by night, snow and meadows by the season, haze and fog by distance.
import { clamp, dot, exp, length, max, min, mix, normalize, pow, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, MOON, NIGHT, SUN, SUN_COLOR } from './daylight'
import { litAt, veilAt } from './figurelight'
import { fogAt, fogTint } from './fog'
import { EYE } from './flight'
import { forestFloor } from './forest'
import { land } from './land'
import { noise2 } from './noise'
import { meadowOn, rockmap, roughly } from './rock'
import { settled } from './roads'
import { AURORA_SEASON, AUTUMN_GOLD, GREEN, SNOWLINE } from './seasons'
import { wetted } from './water'
import { AURORA_POWER } from './weather'

/** rgb the lit land, a how much of the pixel it covers. `ray` is the lens ray, `sky` the sky behind, for the haze. */
export const shadeLand = (uv: vec2, ray: vec3, sky: vec3, skyAbove: vec3, fogDensity: number) => {
  const found = vec4(land.sample(uv))
  if (found.y <= 0) {
    return vec4(0)
  }
  const pos = vec3(EYE + ray * (found.x / 1.5))
  const t = (found.x * length(ray)) / 1.5
  const height = pos.y
  // Close to a rock face the atlas is too coarse, so `rockmap` gives the creased normal, the rock's tone and the snow.
  const surface = vec4(rockmap.sample(uv))
  let n = vec3(roughly(surface))
  const snow = smoothstep(1.4, 1.8, surface.z)
  const tone = min(surface.z, 1.3)
  const steep = smoothstep(0.8, 0.45, n.y)
  // Keep a single copy of the sampler for the meadow, grain and two scales of canopy.
  let field = vec4(0)
  for (let i = 0; i < 4; i += 1) {
    field = vec4(field.yzw, noise2(vec2(pos.xz * (i < 1 ? 0.55 : i < 2 ? 9 : i < 3 ? 28 : 75))))
  }
  const patch = field.x
  const mead = meadowOn(n.y, height, patch)
  const grain = field.y
  // Bare rock, warm in one place and cool in the next.
  const rock = vec3(vec3(0.17, 0.16, 0.14) * tone * mix(vec3(1.2, 1, 0.82), vec3(0.93, 0.98, 1), smoothstep(0.35, 0.65, patch)))
  let meadow = vec3(mix(vec3(0.06, 0.05, 0.035), vec3(0.05, 0.1, 0.025), GREEN))
  meadow = vec3(mix(meadow, vec3(0.14, 0.085, 0.03), AUTUMN_GOLD))
  let albedo = vec3(mix(rock, meadow, mead))
  albedo = vec3(forestFloor(albedo, height, n.y, grain))
  // The forest, its crowns fading to an even dark green with distance; larches turn gold in autumn.
  const far = smoothstep(10, 30, t)
  const crown = smoothstep(0.3, 0.75, field.z * 0.55 + field.w * 0.45)
  const forest = max(surface.w, 0)
  const tree = forest * mix(crown, 0.75, far)
  const pine = vec3(mix(vec3(0.008, 0.022, 0.014), vec3(0.17, 0.08, 0.02), AUTUMN_GOLD * smoothstep(0.55, 0.65, grain)))
  albedo = vec3(mix(albedo, pine, tree) * (1 - 0.45 * forest * (1 - crown) * (1 - far) * (1 - snow)))
  albedo = vec3(mix(albedo, vec3(0.84, 0.89, 0.97), snow * (1 - 0.7 * tree * crown)))
  const laid = vec4(settled(albedo, vec2(pos.xz), grain))
  albedo = vec3(laid.xyz)
  n = vec3(normalize(mix(n, vec3(0, 1, 0), laid.w * 0.9)))
  const lit = litAt(height)
  const sun = vec3(SUN_COLOR * clamp(dot(n, SUN), 0, 1) * lit * 3.4)
  // Joints and steep faces see less of the sky. The sunlit ground bounces a little warm light back up,
  // and edges seen side on catch a rim of sky light.
  const open = mix(1, mix(0.55, 1, smoothstep(0.25, 0.7, tone)) * (1 - 0.25 * steep), (1 - mead) * (1 - snow))
  const ambient = vec3(pow(skyAbove, vec3(2.2)) * (0.5 + 0.5 * n.y) * 1.2 * open)
  const bounce = vec3(SUN_COLOR * lit * 0.25 * max(SUN.y, 0) * (1 - n.y))
  const rim = 0.6 * pow(1 - max(dot(n, vec3(normalize(ray) * -1)), 0), 4)
  let col = vec3(albedo * (sun + ambient * (1 + rim) + bounce))
  col = vec3(col + albedo * vec3(0.62, 0.7, 0.92) * 0.9 * clamp(dot(n, MOON), 0, 1) * NIGHT)
  col = vec3(col + albedo * vec3(0.04, 0.13, 0.11) * (0.4 + 0.6 * n.y) * NIGHT * mix(0.3, 1, AURORA_POWER) * AURORA_SEASON)
  // Alpenglow: the pink on high snow just as the sun goes down or comes up.
  col = vec3(col + vec3(1, 0.45, 0.5) * snow * 0.6 * exp(-pow((ELEV + 0.01) / 0.05, 2)) * smoothstep(2, 3.4, height))
  col = vec3(col * mix(0.8, 1, smoothstep(2, 18, t)))
  col = vec3(wetted(vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.45))), uv))
  // Haze in the sky's own color, so far slopes melt into it; fog in the valleys on foggy days.
  col = vec3(mix(col, sky, 1 - exp(-0.04 * t)))
  // A thin veil of mist on the lower slopes of the range softens it.
  col = vec3(mix(col, sky, 0.42 * veilAt(height, t)))
  col = vec3(mix(col, fogTint(sky), fogAt(height, t, fogDensity)))

  // The land ends behind the front range, its low ground first: past it the far ranges show.
  const low = smoothstep(21, 29, t) * smoothstep(1.5, 0.7, height)

  return vec4(col, found.y * (1 - smoothstep(30, 38, t)) * (1 - low))
}
