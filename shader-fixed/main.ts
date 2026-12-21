// The picture, put together each frame in three steps. The sky with its lights, clouds and far ranges
// is soft, so it is drawn at half size, and so are the veils in front: summit clouds, mist, rain and snow.
// That leaves the frame's time for the land, its pines and the stars, drawn as sharp as the screen. The camera turns slowly (`pan`): the land slides, the sky half as far. Engines: terrain (the land), relief (its march), landlight, ranges (the far ridgelines), pines, treeshadow, forest, fog, fireflies, highclouds, summitclouds, storm, rainbow, snow, atmosphere, clouds, aurora, night, milkyway, daylight (the clock), weather (each day's draw) and seasons.
import { buffer, dot, length, mix, picture, shader, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { halo, moon, skyColor, sunDisc } from './atmosphere'
import { aurora } from './aurora'
import { clouds } from './clouds'
import { NIGHT } from './daylight'
import { fireflies } from './fireflies'
import { fogTint, groundMist } from './fog'
import { heights, reachNear, reachMid, skyline } from './heightmap'
import { cirrus, lensClouds } from './highclouds'
import { shadeLand } from './landlight'
import { galaxy, milkyWay } from './milkyway'
import { meteors, stars } from './night'
import { PAN, PAN_FAR } from './pan'
import { step01 } from './noise'
import { fbmTile } from './noisetex'
import { shadePines } from './pinelight'
import { pines } from './pines'
import { farRanges } from './ranges'
import { rainbow } from './rainbow'
import { relief, surface } from './relief'
import { AURORA_SEASON } from './seasons'
import { sunlit } from './shadows'
import { snowfall } from './snow'
import { rainAndLightning, stormDeck } from './storm'
import { summitClouds } from './summitclouds'
import { bakedView, MARGIN, view } from './terrain'
import { treeshade } from './treeshadow'
import { AURORA_POWER } from './weather'

/** The sky and all that stands in it: rgb, and in a how clearly the stars show through. */
const heavens: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 }, p => {
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const rd = view(vec2(p.point.x + PAN_FAR * size.y, p.point.y))
  const base = skyColor(rd)
  const ring = halo(rd)
  const haze = vec3(base + ring * 0.5)
  const lights = vec3(vec4(aurora.sample(p.uv)).rgb * 1.15 * NIGHT * AURORA_POWER * AURORA_SEASON)
  const open = vec3(base + lights + milkyWay(rd))
  let col = vec3(clouds(rd, cirrus(rd, vec3(moon(rd, open, vec3(base + lights), vec3(0, 0, 1)) + sunDisc(rd) + ring))))
  col = vec3(rainbow(vec3(stormDeck(rd, col, haze)), rd))
  col = vec3(farRanges(col, haze, fogTint(haze), X + PAN_FAR, Y))

  return vec4(col, 1 - smoothstep(0.02, 0.12, length(vec3(col - open))))
})

/** What hangs in front of the land, laid over `under`: summit and lens clouds, mist, rain, snow, fireflies. */
const veiled = (under: vec3, haze: vec3, X: number, Y: number, W: number) => {
  let col = vec3(lensClouds(vec3(summitClouds(under, haze, X - W * 0.5 + PAN, Y)), haze, X - W * 0.5 + PAN, Y))
  col = vec3(rainAndLightning(vec3(groundMist(col, fogTint(haze), X, Y)), haze, X, Y, W))

  return vec3(snowfall(col, haze, X, Y) + fireflies(X, Y))
}

/** The veils over black in rgb, and in a how much of what lies behind them shows. */
const veils: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 }, p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const rd = view(p.point)
  const haze = vec3(skyColor(rd) + halo(rd) * 0.5)
  const dark = veiled(vec3(0), haze, X, Y, W)
  const light = veiled(vec3(1), haze, X, Y, W)

  return vec4(dark, dot(vec3(light - dark), vec3(0.3333)))
})

/** The lit land and its pines as the standing camera drew them: rgb over black, a their cover. */
const landscape: Buffer = buffer({ filter: 'linear' }, p => {
  const rd = bakedView(p.point)
  const haze = vec3(skyColor(rd) + halo(rd) * 0.5)
  const above = skyColor(vec3(0, 1, 0))
  const land = vec4(shadeLand(p.uv, rd, haze, above))
  const glow = vec3(vec4(aurora.sample(p.uv)).rgb * NIGHT * AURORA_POWER * AURORA_SEASON)
  const lit = vec3(land.rgb + glow * smoothstep(0.35, 0.8, dot(land.rgb, vec3(0.3, 0.5, 0.2))) * 0.35)
  const wood = vec4(pines.sample(p.uv))
  const front = shadePines(vec3(lit * land.a * (1 - 0.35 * wood.z * step01(0.02 - wood.x) * (1 - 0.5 * NIGHT))), p.uv, rd, haze, fogTint(haze), above, 0, 0)

  return vec4(front, 1 - (1 - land.a) * (1 - wood.x))
})

const sky = picture(p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const far = vec4(heavens.sample(p.uv))
  let col = vec3(far.rgb + (stars(X + PAN_FAR, Y) * vec3(0.85, 0.9, 1) + meteors(X, Y, W)) * NIGHT * far.a)
  // The land's layer slides as the camera turns; the smooth read keeps the slide free of crawl.
  const land = vec4(landscape.sample(vec2(0.5 + (p.uv.x - 0.5 + PAN / W) / MARGIN, p.uv.y)))
  col = vec3(col * (1 - land.a) + land.rgb)
  const veil = vec4(veils.sample(p.uv))

  return vec4(col * veil.a + veil.rgb, 1)
})

export default shader({ fps: 30, passes: [fbmTile, heights, reachNear, reachMid, skyline, relief, surface, sunlit, pines, treeshade, aurora, galaxy, heavens, veils, landscape, sky] })
