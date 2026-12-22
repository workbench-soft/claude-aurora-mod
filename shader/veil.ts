// The soft clouds, drawn small and stretched over the picture: they have no hard edges, so they lose no detail.
// `backVeil` holds the high clouds, the cirrus and the storm deck behind the land, `capVeil` the clouds on the summits.
import { buffer, dot, mix, normalize, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { clouds, halo, skyColor } from './atmosphere'
import { EYE, lens } from './flight'
import { land } from './land'
import { cirrus, lensClouds } from './highclouds'
import { stormDeck } from './storm'
import { summitClouds } from './summitclouds'

/** The high clouds are the softest, so they are drawn the smallest. The heaps on the summits keep more detail. */
const WISPS = { scale: 0.27, float: 16, filter: 'linear' } as const
const HEAPS = { scale: 0.33, float: 16, filter: 'linear' } as const
const hazeAt = (rd: vec3) => vec3(skyColor(rd) + halo(rd) * 0.5)

/** The summit clouds hang on an upright sheet through both summits, fixed in the world, so they keep their place
 * and size on the summits as the camera flies. One unit of the sheet's frame is 8.6 world units, about one screen
 * height at the summits from home, so the clouds there look as they did when they were drawn on the screen. */
const SHEET_FROM = vec2(-3.31, 13.69)
const SHEET_ALONG = vec2(0.958, -0.286)
const SHEET_FACING = vec2(0.286, 0.958)
const SHEET_UNIT = 8.6
/** Where a ray from `lens` meets the sheet: x along it and y up, in the frame of `CAP_LEFT` and `CAP_RIGHT`, z how far ahead. z is 99 when the ray misses it. */
export const sheetAt = (ray: vec3) => {
  const toward = dot(vec2(ray.xz), SHEET_FACING)
  const s = dot(vec2(SHEET_FROM - EYE.xz), SHEET_FACING) / (toward > 0.001 ? toward : 0.001)
  const at = vec3(EYE + ray * s)

  return toward > 0.001 && s > 0.66 ? vec3(dot(vec2(at.xz - SHEET_FROM), SHEET_ALONG) / SHEET_UNIT - 0.363, (at.y - 1.7) / SHEET_UNIT + 0.305, 1.5 * s) : vec3(0, -9, 99)
}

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
  const ray = vec3(lens(p.point))
  const sheet = vec3(sheetAt(ray))
  if (sheet.z > 90) {
    return vec4(0)
  }
  const haze = hazeAt(vec3(normalize(ray)))

  // A camera that flies through the sheet passes the clouds by: they thin out as it comes close.
  return vec4(lensClouds(vec4(summitClouds(vec4(0), haze, sheet.x, sheet.y)), haze, sheet.x, sheet.y) * smoothstep(1.5, 4, sheet.z))
})

/** Lays a veil over a color. */
export const veiled = (under: vec3, veil: vec4) => vec3(under * (1 - veil.a) + veil.rgb)

/** How much of the summit clouds shows at a pixel. They hang on their sheet: land nearer than it hides them, and a summit stands half inside its own cloud. */
export const capShows = (uv: vec2, ray: vec3) => {
  const found = vec4(land.sample(uv))
  const reach = sheetAt(ray).z

  return mix(1, smoothstep(reach - 0.6, reach + 0.6, found.x), found.y)
}
