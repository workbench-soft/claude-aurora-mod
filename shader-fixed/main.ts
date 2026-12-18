// The picture: sky, lights, clouds, the far ranges, the lit land and its pines, put together each frame.
// Engines: terrain (the land), relief (its march), landlight, ranges (the far ridgelines), pines,
// drift (the camera's sway), forest, fog, fireflies, highclouds, summitclouds, storm, rainbow, snow, atmosphere, aurora, night, milkyway, daylight (the clock), weather (each day's draw) and seasons.
import { dot, mix, picture, shader, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { clouds, halo, moon, skyColor, sunDisc } from './atmosphere'
import { aurora } from './aurora'
import { NIGHT } from './daylight'
import { drifted, shiftAt } from './drift'
import { fireflies } from './fireflies'
import { fogTint, groundMist } from './fog'
import { cirrus, lensClouds } from './highclouds'
import { shadeLand } from './landlight'
import { galaxy, milkyWay } from './milkyway'
import { meteors, stars } from './night'
import { pines, shadePines } from './pines'
import { farRanges } from './ranges'
import { rainbow } from './rainbow'
import { relief, surface } from './relief'
import { AURORA_SEASON } from './seasons'
import { snowfall } from './snow'
import { rainAndLightning, stormDeck } from './storm'
import { summitClouds } from './summitclouds'
import { view } from './terrain'
import { AURORA_POWER } from './weather'

const sky = picture(p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const rd = view(p.point)
  const base = skyColor(rd)
  const ring = halo(rd)
  const haze = vec3(base + ring * 0.5)
  const glow = NIGHT * AURORA_POWER * AURORA_SEASON
  const lights = vec4(aurora.sample(p.uv))
  let col = vec3(base + stars(X, Y) * vec3(0.85, 0.9, 1) * NIGHT + lights.rgb * 1.15 * glow)
  col = vec3(col + meteors(X, Y, W) * NIGHT + milkyWay(rd))
  col = vec3(clouds(rd, cirrus(rd, vec3(moon(rd, col, vec3(base + lights.rgb * 1.15 * glow), vec3(0, 0, 1)) + sunDisc(rd) + ring))))
  col = vec3(rainbow(vec3(stormDeck(rd, col, haze)), rd))
  const tint = fogTint(haze)
  col = vec3(farRanges(col, haze, tint, X, Y))

  const above = skyColor(vec3(0, 1, 0))
  const src = vec2(drifted(p.uv, rd.z))
  const ray = view(vec2(src.x * size.x, src.y * size.y))
  const land = vec4(shadeLand(src, ray, haze, above))
  const shine = dot(land.rgb, vec3(0.3, 0.5, 0.2))
  const lit = vec3(land.rgb + lights.rgb * smoothstep(0.35, 0.8, shine) * 0.35 * glow)
  const cap = vec2(vec2(X - W * 0.5, Y) + shiftAt(22))
  col = vec3(summitClouds(vec3(mix(col, lit, land.a)), haze, cap.x, cap.y))
  col = vec3(lensClouds(col, haze, cap.x, cap.y))
  col = vec3(shadePines(col, src, ray, haze, tint, above, X, Y))
  col = vec3(rainAndLightning(vec3(groundMist(col, tint, X, Y)), haze, X, Y, W))
  col = vec3(snowfall(col, haze, X, Y) + fireflies(X, Y))

  return vec4(col, 1)
})

export default shader({ fps: 30, passes: [relief, surface, pines, aurora, galaxy, sky] })
