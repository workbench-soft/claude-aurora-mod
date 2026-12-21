// The picture: sky, lights, clouds, the far ranges, the lit land and its pines, put together each frame.
// Engines: flight (the camera's path), terrain (the land), strata and land (where each pixel meets it),
// atlas (the ground from above), landlight, ranges (the far ridgelines), pines, treeshape, pinelight, forest, fog,
// lake, falls, water (both, drawn small), boats,
// fireflies, highclouds, summitclouds, storm, rainbow, snow, atmosphere, aurora, night, milkyway, daylight (the clock),
// weather (each day's draw), seasons and film (the grade laid over the finished picture).
import { dot, max, mix, normalize, picture, shader, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { halo, moon, skyColor, sunDisc } from './atmosphere'
import { atlas } from './atlas'
import { aurora } from './aurora'
import { fleet } from './boats'
import { NIGHT } from './daylight'
import { lean } from './drift'
import { grade } from './film'
import { fireflies } from './fireflies'
import { AHEAD, heading, lens, OVERHEAD, PAN, pose } from './flight'
import { banks, fogTint, groundMist } from './fog'
import { land } from './land'
import { shadeLand } from './landlight'
import { galaxy, milkyWay } from './milkyway'
import { meteors, stars } from './night'
import { shadePines } from './pinelight'
import { cards, grove, pines } from './pines'
import { crests, farRanges } from './ranges'
import { rainbow } from './rainbow'
import { rockmap } from './rock'
import { rockTile } from './rocktile'
import { AURORA_SEASON } from './seasons'
import { snowfall } from './snow'
import { waters } from './water'
import { rainAndLightning } from './storm'
import { heights } from './heights'
import { runs, skyline, strata } from './strata'
import { backVeil, capShows, capVeil, veiled } from './veil'
import { AURORA_POWER } from './weather'

const sky = picture(p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const ray = lens(p.point)
  const rd = vec3(normalize(ray))
  const base = skyColor(rd)
  const ring = halo(rd)
  const haze = vec3(base + ring * 0.5)
  const glow = NIGHT * AURORA_POWER * AURORA_SEASON
  const lights = vec4(aurora.sample(vec2(p.uv.x, max(p.uv.y, 0.36))))
  let col = vec3(base)
  // The far ranges hide the sky below this line. The stars and the ranges slide with the camera's heading.
  if (Y > 0.35) {
    col = vec3(base + stars(X + PAN, Y) * vec3(0.85, 0.9, 1) * NIGHT + lights.rgb * 1.15 * glow)
    col = vec3(col + meteors(X, Y, W) * NIGHT + milkyWay(rd))
    col = vec3(veiled(vec3(moon(rd, col, vec3(base + lights.rgb * 1.15 * glow), AHEAD) + sunDisc(rd) + ring), vec4(backVeil.sample(p.uv))))
    col = vec3(rainbow(col, rd))
  }
  const tint = fogTint(haze)
  col = vec3(farRanges(col, haze, tint, Y, p.uv.x))

  const above = vec3(OVERHEAD)
  const ground = vec4(shadeLand(p.uv, ray, haze, above))
  const shine = dot(ground.rgb, vec3(0.3, 0.5, 0.2))
  const lit = vec3(ground.rgb + lights.rgb * smoothstep(0.35, 0.8, shine) * 0.35 * glow)
  col = vec3(veiled(vec3(mix(col, lit, ground.a)), vec4(capVeil.sample(p.uv) * capShows(p.uv, X - 0.5 * W + PAN))))
  col = vec3(shadePines(col, p.uv, ray, haze, tint, above))
  col = vec3(rainAndLightning(vec3(groundMist(col, tint, X, Y)), haze, X, Y, W))
  col = vec3(snowfall(col, haze, X, Y) + fireflies(X, Y))

  return vec4(grade(col, p.uv, rd, haze), 1)
})

export default shader({ fps: 30, passes: [lean, pose, heading, atlas, heights, rockTile, strata, runs, skyline, land, rockmap, banks, waters, grove, pines, fleet, cards, aurora, galaxy, crests, backVeil, capVeil, sky] })
