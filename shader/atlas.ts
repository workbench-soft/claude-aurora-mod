// The whole world seen from above, drawn once: the fine normal of the land and where the forest grows.
// The land pass finds where a pixel's ray lands; this says what the ground is like there.
//   atlas: x and y the normal's x and z, z how level the ground is, w forest cover, or under water minus ten times the depth
import { buffer, min, mix, normalize, sqrt, max, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { forestCover } from './forest'
import { bed, ground } from './terrain'

/** The corner of the mapped world and its size, in world units. */
export const ATLAS_CORNER = vec2(-28, -4)
export const ATLAS_SPAN = vec2(56, 40)

export const atlas: Buffer = buffer({ once: true, size: [2048, 1536], filter: 'linear', float: 16 }, p => {
  const at = vec2(ATLAS_CORNER + p.uv * ATLAS_SPAN)
  const e = 0.02
  const dx = ground(vec2(at.x - e, at.y), 1) - ground(vec2(at.x + e, at.y), 1)
  const dz = ground(vec2(at.x, at.y - e), 1) - ground(vec2(at.x, at.y + e), 1)
  const n = vec3(normalize(vec3(dx, 2 * e, dz)))

  const top = ground(at, 0)
  const under = top - bed(at, 0)

  return vec4(n.x, n.z, n.y, under > 0.0005 ? under * -10 : forestCover(at, top, n.y))
})

/** 1 inside the mapped world, falling to 0 over its last 3 units: past it the land is a level plain (`PLAIN`), so the camera can turn all the way round. */
export const mapped = (xz: vec2) =>
  smoothstep(0, 3, min(min(xz.x - ATLAS_CORNER.x, ATLAS_CORNER.x + ATLAS_SPAN.x - xz.x), min(xz.y - ATLAS_CORNER.y, ATLAS_CORNER.y + ATLAS_SPAN.y - xz.y)))
/** The plain's height past the map: low behind and to the sides, gone beyond the range ahead, where the land drops away for the far ranges. */
export const plainAt = (z: number) => (z > 30 ? -4 : 0.4)

/** The ground at a world point: xyz its normal, w its forest cover. A knife edge stays steep, not flat. Past the map, level and bare. */
export const atlasAt = (xz: vec2) => vec4(mix(vec4(0, 0, 1, 0), vec4(atlas.sample(vec2((xz - ATLAS_CORNER) / ATLAS_SPAN), 0)), mapped(xz)))
export const lie = (a: vec4) => {
  const up = min(sqrt(max(1 - a.x * a.x - a.y * a.y, 0)), a.z)

  return vec4(normalize(vec3(a.x, up, a.y)), a.w)
}
