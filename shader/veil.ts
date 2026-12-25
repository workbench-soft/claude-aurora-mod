// The soft clouds, drawn small and stretched over the picture: they have no hard edges, so they lose no detail.
// `backVeil` holds the high clouds, the cirrus and the storm deck behind the land, `capVeil` the clouds on the summits.
import { buffer, floor, max, mix, normalize, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { halo, skyColor } from './atmosphere'
import { lens } from './flight'
import { godRays, RAY_LIGHT } from './godrays'
import { land } from './land'
import { cirrus, LIGHT } from './highclouds'
import { stormDeck } from './storm'
import { heaps } from './summitclouds'

/** The high clouds are the softest, so they are drawn the smallest. The heaps on the summits keep more detail. */
const WISPS = { scale: 0.27, float: 16, filter: 'linear' } as const
const HEAPS = { scale: 0.25, float: 16, filter: 'linear' } as const
const hazeAt = (rd: vec3) => vec3(skyColor(rd) + halo(rd) * 0.5)

/** Color times cover in rgb, cover in a. */
export const backVeil: Buffer = buffer(WISPS, p => {
  // Below this line the far ranges hide the sky.
  if (p.uv.y < 0.34) {
    return vec4(0)
  }
  const rd = vec3(normalize(lens(p.point)))

  return vec4(stormDeck(rd, vec4(cirrus(rd, vec4(0))), hazeAt(rd)))
})

/** The day's clouds (`heaps`): light times cover, how far ahead times cover, the god rays, the cover in a. */
export const capVeil: Buffer = buffer(HEAPS, p => {
  const ray = vec3(lens(p.point))

  return vec4(heaps(ray, 0.5 * ((floor(p.cell.x) + floor(p.cell.y)) % 2)) + vec4(0, 0, godRays(vec3(normalize(ray))), 0))
})

/** Lays a veil over a color. */
export const veiled = (under: vec3, veil: vec4) => vec3(under * (1 - veil.a) + veil.rgb)

/** The day's clouds over a color, and the god rays in the air before both. Land nearer than a cloud hides it, and a summit stands half inside its own. */
export const clouded = (under: vec3, haze: vec3, uv: vec2, much: number) => {
  // Two reads a pixel of the veil apart: its pixels take turns at where they look (`heaps`), and this evens them out.
  const apart = vec2(0.5 / (size.x * HEAPS.scale), 0)
  const cloud = vec4((capVeil.sample(vec2(uv + apart)) + capVeil.sample(vec2(uv - apart))) * 0.5)
  const found = vec4(land.sample(uv))
  const cover = max(cloud.a, 0.001)
  const reach = cloud.y / cover
  const shows = mix(1, smoothstep(reach - 0.6, reach + 0.6, found.x), found.y)
  const body = vec3(mix(mix(haze * 0.6, LIGHT * 0.5, 0.5), LIGHT * 1.15, cloud.x / cover))

  // Near land has little air before it, so the shafts are faint there.
  const air = mix(1, smoothstep(0, 16, found.x), found.y)

  return vec3(mix(under, mix(body, haze, smoothstep(12, 40, reach) * 0.6), cloud.a * shows * much) + RAY_LIGHT * cloud.z * air * much)
}
