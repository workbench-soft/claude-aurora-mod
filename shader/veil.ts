// The soft clouds, drawn small and stretched over the picture: they have no hard edges, so they lose no detail.
// `backVeil` holds the high clouds, the cirrus and the storm deck behind the land, `capVeil` the clouds on the summits.
import { buffer, clamp, mix, normalize, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { clouds, halo, skyColor } from './atmosphere'
import { DIP } from './drift'
import { lens, PAN, SUMMIT_LEFT, SUMMIT_REACH, SUMMIT_RIGHT } from './flight'
import { land } from './land'
import { cirrus, lensClouds } from './highclouds'
import { stormDeck } from './storm'
import { summitClouds } from './summitclouds'

/** The high clouds are the softest, so they are drawn the smallest. The heaps on the summits keep more detail. */
const WISPS = { scale: 0.27, float: 16, filter: 'linear' } as const
const HEAPS = { scale: 0.33, float: 16, filter: 'linear' } as const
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
  // The summits stay inside this band of the screen, at rest and while the camera tilts down.
  if (p.uv.y < 0.3 || p.uv.y > 0.9) {
    return vec4(0)
  }
  const haze = hazeAt(vec3(normalize(lens(p.point))))
  const x = (p.point.x - size.x * 0.5) / size.y + PAN
  const Y = p.point.y / size.y + DIP

  return vec4(lensClouds(vec4(summitClouds(vec4(0), haze, x, Y)), haze, x, Y))
})

/** Lays a veil over a color. */
export const veiled = (under: vec3, veil: vec4) => vec3(under * (1 - veil.a) + veil.rgb)

/** How much of the summit clouds shows at a pixel. They hang at the summits' depth: land nearer than that hides them, and a summit stands half inside its own cloud. `x` runs from the middle of the screen plus the pan. */
export const capShows = (uv: vec2, x: number) => {
  const found = vec4(land.sample(uv))
  const between = mix(SUMMIT_REACH.x, SUMMIT_REACH.y, clamp((x - SUMMIT_LEFT.x) / (SUMMIT_RIGHT.x - SUMMIT_LEFT.x + 0.0001), 0, 1))
  const reach = SUMMIT_LEFT.x > 50 ? (SUMMIT_RIGHT.x > 50 ? 12 : SUMMIT_REACH.y) : SUMMIT_RIGHT.x > 50 ? SUMMIT_REACH.x : between

  return mix(1, smoothstep(reach - 0.6, reach + 0.6, found.x), found.y)
}
