// The picture: sky, lights, clouds, the far ranges, the lit land and its pines, put together each frame.
// Engines: flight (the camera's path), terrain (the land), strata and land (where each pixel meets it),
// atlas (the ground from above), landlight, ranges (the far ridgelines), pines, treekind, treeshape, pinelight, forest, fog,
// lake, falls, water (both, drawn small), crowd (the boats, beasts, people and village, placed by cast, painted last),
// fireflies, wisps (ball lightning and wandering lights), highclouds, summitclouds, storm, rainbow, snow, atmosphere, aurora, night, milkyway, daylight (the clock),
// weather (each day's draw), seasons and film (the grade laid over the finished picture).
import { dot, max, mix, normalize, picture, shader, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { halo, moon, skyColor, sunDisc } from './atmosphere'
import { atlas } from './atlas'
import { aurora } from './aurora'
import { NIGHT } from './daylight'
import { DIP, FADE_IN, lean, LIFT, TILTING } from './drift'
import { grade } from './film'
import { fireflies } from './fireflies'
import { AHEAD, heading, lens, OVERHEAD, PAN, pose } from './flight'
import { banks, fogTint, groundMist } from './fog'
import { land } from './land'
import { shadeLand } from './landlight'
import { galaxy, milkyWay, stars } from './milkyway'
import { meteors } from './night'
import { shadePines } from './pinelight'
import { cards, grove, pines } from './pines'
import { crowd } from './crowd'
import { crests, farRanges } from './ranges'
import { rainbow } from './rainbow'
import { rockmap } from './rock'
import { rockTile } from './rocktile'
import { AURORA_SEASON } from './seasons'
import { snowfall } from './snow'
import { waters } from './water'
import { wisps } from './wisps'
import { lightning, rainfall } from './storm'
import { heights } from './heights'
import { runs, skyline, strata } from './strata'
import { backVeil, capVeil, clouded, veiled } from './veil'
import { AURORA_POWER } from './weather'

const sky = picture(p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  // H is the height on the screen, Y the height in the settled frame: the flat layers slide with the land while the camera tilts down.
  const H = p.point.y / size.y
  const Y = H + DIP
  const ray = lens(p.point)
  const rd = vec3(normalize(ray))
  const bank = vec4(banks.sample(p.uv))
  const base = skyColor(rd)
  const ring = halo(rd)
  const haze = vec3(base + ring * 0.5)
  const glow = NIGHT * AURORA_POWER * AURORA_SEASON
  const lights = vec4(aurora.sample(vec2(p.uv.x, max(p.uv.y, 0.36 - DIP))))
  // The real stars hang in the sky: each keeps its bearing and its height over the horizon as the camera turns.
  let col = vec3(base + stars(rd) * NIGHT)
  // At rest the far ranges hide the sky below this line, so no engine draws its lights and clouds there.
  // While the camera tilts down, the sky under the line keeps its stars and the rest fades out toward it.
  // The line fades over a band, so where the ranges dip below it the glow thins out instead of stopping at an edge.
  if (H > 0.29 + LIFT) {
    let full = vec3(col + lights.rgb * 1.2 * glow + meteors(X, Y, W) * NIGHT + milkyWay(rd))
    full = vec3(veiled(vec3(moon(rd, full, vec3(base + lights.rgb * 1.2 * glow), AHEAD) + sunDisc(rd) + ring), vec4(backVeil.sample(p.uv))))
    col = vec3(mix(col, vec3(rainbow(full, rd)), mix(1, smoothstep(0.36 + LIFT, 0.8 + LIFT, H), TILTING) * smoothstep(0.29 + LIFT, 0.37 + LIFT, H)))
  }
  // The lightning strikes far off: the ranges and the land in front hide it.
  col = vec3(lightning(col, X + PAN, Y, W))
  const tint = fogTint(haze)
  // The land only moves down the screen in the tilt, so each line it stays under holds on the screen too.
  if (H <= 0.64 + LIFT) {
    col = vec3(farRanges(col, haze, tint, Y, p.uv.x))
  }

  const above = vec3(OVERHEAD)
  const ground = vec4(shadeLand(p.uv, ray, haze, above, bank.x))
  const shine = dot(ground.rgb, vec3(0.3, 0.5, 0.2))
  const lit = vec3(ground.rgb + lights.rgb * smoothstep(0.35, 0.8, shine) * 0.35 * glow)
  col = vec3(clouded(vec3(mix(col, lit, ground.a)), haze, p.uv, mix(1, smoothstep(0.3 + LIFT, 0.45 + LIFT, H), TILTING)))
  col = vec3(shadePines(col, p.uv, ray, haze, tint, above, bank.x))
  if (H <= 0.2 + LIFT) {
    col = vec3(groundMist(col, tint, bank.x, Y))
  }
  col = vec3(snowfall(vec3(rainfall(col, haze, X, Y)), haze, X, Y))
  if (H <= 0.36 + LIFT) {
    col = vec3(col + fireflies(p.uv, p.point) + wisps(p.uv, X, Y, W))
  }

  return vec4(grade(col, p.uv, rd, haze) * FADE_IN, FADE_IN)
})

export default shader({ fps: 30, passes: [lean, pose, heading, atlas, heights, rockTile, strata, runs, skyline, land, rockmap, banks, waters, grove, pines, cards, aurora, galaxy, crests, backVeil, capVeil, sky, crowd] })
