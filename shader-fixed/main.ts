// The picture, put together each frame in three steps. The sky with its lights, clouds and far ranges
// is soft, so it is drawn at half size, and so are the veils in front: summit clouds, mist, rain and snow.
// That leaves the frame's time for the land, its pines and the stars, drawn as sharp as the screen. The camera turns slowly and leans toward the mouse (`pan`, `drift`): the land slides, the sky half as far.
// Last comes the film look: the far land read a little soft, the bright sky's glow over the ridges, and the grade. Engines: terrain (the land), relief (its march), landlight, ranges (the far ridgelines), pines, treeshadow, forest, fog, fireflies, wisps, highclouds, summitclouds, storm, rainbow, snow, atmosphere, clouds, aurora, night, milkyway, daylight (the clock), weather (each day's draw), seasons, veils and film.
import { buffer, dot, length, max, min, mix, picture, shader, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { halo, moon, skyColor, sunDisc } from './atmosphere'
import { aurora } from './aurora'
import { NIGHT } from './daylight'
import { grade } from './film'
import { fogTint } from './fog'
import { heights, reachNear, reachMid, skyline } from './heightmap'
import { FADE_IN, lean } from './drift'
import { shadeLand } from './landlight'
import { galaxy, milkyWay, stars } from './milkyway'
import { meteors } from './night'
import { farPoint, landUV } from './pan'
import { step01 } from '../shader/noise'
import { fbmTile } from './noisetex'
import { shadePines } from './pinelight'
import { crowd, figures } from './crowd'
import { shadeFigures } from './figurelight'
import { pines } from './pines'
import { farRanges } from './ranges'
import { rainbow } from './rainbow'
import { relief, surface } from './relief'
import { AURORA_SEASON } from './seasons'
import { sunlit } from './shadows'
import { lightning, overcast } from './storm'
import { bakedView, MARGIN, view } from './terrain'
import { treeshade } from './treeshadow'
import { veils } from './veils'
import { waters } from './waters'
import { AURORA_POWER } from './weather'

/** The sky and all that stands in it: rgb, and in a how clearly the stars show through. */
const heavens: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 }, p => {
  const at = farPoint(p.point)
  const rd = view(at)
  const base = skyColor(rd)
  const ring = halo(rd)
  const haze = vec3(base + ring * 0.5)
  const lights = vec3(vec4(aurora.sample(p.uv)).rgb * 1.15 * NIGHT * AURORA_POWER * AURORA_SEASON)
  const open = vec3(base + lights + milkyWay(rd))
  let col = vec3(rainbow(vec3(overcast(rd, vec3(moon(rd, open, vec3(base + lights), vec3(0, 0, 1)) + sunDisc(rd) + ring), haze, p.uv.y)), rd))
  // The lightning strikes far off: the ranges and the land in front hide it.
  col = vec3(farRanges(vec3(lightning(col, at.x / size.y, at.y / size.y, size.x / size.y)), haze, fogTint(haze), at.x / size.y, at.y / size.y))

  return vec4(col, 1 - smoothstep(0.02, 0.12, length(vec3(col - open))))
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

/** The bright part of the sky at a point, where no land hides it. */
const bright = (at: vec2) => vec3(max(vec3(min(vec4(heavens.sample(at)).rgb, vec3(1.6)) - 0.7), vec3(0)) * (1 - vec4(landscape.sample(landUV(at))).a))

/** The glow of the bright sky, drawn tiny: the picture reads it back as a soft bloom. */
const glow: Buffer = buffer({ scale: 0.125, filter: 'linear', float: 16 }, p => {
  const d = vec2(2 / size.x, 2 / size.y)

  return vec4((bright(vec2(p.uv + d)) + bright(vec2(p.uv - d)) + bright(vec2(p.uv + vec2(d.x, -d.y))) + bright(vec2(p.uv + vec2(-d.x, d.y)))) * 0.25, 1)
})

const sky = picture(p => {
  const W = size.x / size.y
  const X = p.point.x / size.y
  const Y = p.point.y / size.y
  const back = farPoint(p.point)
  const far = vec4(heavens.sample(p.uv))
  let col = vec3(far.rgb + (stars(view(back)) + meteors(X, Y, W)) * NIGHT * far.a)
  // The land's layer slides as the camera turns. Four reads soften it, wider up the frame, where the far range stands.
  const at = landUV(p.uv)
  const soft = mix(0.25, 1, smoothstep(0.25, 0.6, Y))
  const r = vec2(soft / size.x / MARGIN, soft / size.y)
  const land = vec4((landscape.sample(vec2(at + r)) + landscape.sample(vec2(at - r)) + landscape.sample(vec2(at + vec2(r.x, -r.y))) + landscape.sample(vec2(at + vec2(-r.x, r.y)))) * (at.y < 1 ? 0.25 : 0))
  col = vec3(col * (1 - land.a) + land.rgb)
  // The boats, the eagles, the beasts, the people and the villages stand on the land, as in the flight.
  col = vec3(shadeFigures(col, at, bakedView(vec2(at * size)), far.rgb, fogTint(far.rgb), skyColor(vec3(0, 1, 0))))
  const veil = vec4(veils.sample(p.uv))
  col = vec3(col * veil.a + veil.rgb)
  // The bright sky glows over what stands in front of it.
  const g = vec2(6 / size.x, 6 / size.y)
  const bloom = vec3(vec4(glow.sample(p.uv)).rgb * 0.4 + (vec4(glow.sample(vec2(p.uv + g))).rgb + vec4(glow.sample(vec2(p.uv - g))).rgb + vec4(glow.sample(vec2(p.uv + vec2(g.x, -g.y)))).rgb + vec4(glow.sample(vec2(p.uv + vec2(-g.x, g.y)))).rgb) * 0.15)
  col = vec3(col + bloom * 0.45 * (1 - min(col, vec3(1))))

  return vec4(grade(col, p.uv, view(back), far.rgb) * FADE_IN, FADE_IN)
})

export default shader({ fps: 30, passes: [fbmTile, heights, reachNear, reachMid, skyline, relief, surface, sunlit, pines, treeshade, figures, crowd, aurora, galaxy, lean, heavens, veils, waters, landscape, glow, sky] })
