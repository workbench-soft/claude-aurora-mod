// The soft clouds, drawn small and stretched over the picture: they have no hard edges, so they lose no detail.
// `backVeil` holds the high clouds, the cirrus and the storm deck behind the land, `capVeil` the clouds on the summits.
import { buffer, normalize, size, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { clouds, halo, skyColor } from './atmosphere'
import { lens, PAN } from './flight'
import { cirrus, lensClouds } from './highclouds'
import { stormDeck } from './storm'
import { summitClouds } from './summitclouds'

/** The high clouds are the softest, so they are drawn the smallest. The heaps on the summits keep more detail. */
const WISPS = { scale: 0.3, float: 16, filter: 'linear' } as const
const HEAPS = { scale: 0.42, float: 16, filter: 'linear' } as const
const hazeAt = (rd: vec3) => vec3(skyColor(rd) + halo(rd) * 0.5)

/** Color times cover in rgb, cover in a. */
export const backVeil: Buffer = buffer(WISPS, p => {
  // Below this line the far ranges hide the sky.
  if (p.uv.y < 0.34) {
    return vec4(0)
  }
  const rd = vec3(normalize(lens(p.point)))

  return vec4(stormDeck(rd, vec4(clouds(rd, vec4(cirrus(rd, vec4(0))))), hazeAt(rd)))
})

export const capVeil: Buffer = buffer(HEAPS, p => {
  const haze = hazeAt(vec3(normalize(lens(p.point))))
  const x = (p.point.x - size.x * 0.5) / size.y + PAN
  const Y = p.point.y / size.y

  return vec4(lensClouds(vec4(summitClouds(vec4(0), haze, x, Y)), haze, x, Y))
})

/** Lays a veil over a color. */
export const veiled = (under: vec3, veil: vec4) => vec3(under * (1 - veil.a) + veil.rgb)
