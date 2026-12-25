// Finds the land under every pixel once, at start and on resize, at full size, and keeps what lighting needs
// in two buffers, so the sun can move every frame without looking again.
// Both hold 8 bits a lane, a third of the memory of floats, which lets the app draw them sharper.
//   relief: x and y the distance in two bytes (`depthOf` reads it), z how much of the pixel the land covers, w canopy
//   surface: x and y the normal's x and z from 0 to 1, z grain, or on the water its depth (`waters`), w forest cover
import { buffer, clamp, exp, floor, fract, min, normalize, size, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { forestCover, canopy } from '../shader/forest'
import { ACROSS, DEPTHS, NEAREST, skyline } from './heightmap'
import { fbm2 } from '../shader/noise'
import { bed, flood, ground, WATER } from '../shader/terrain'
import { bakedView, EYE } from './terrain'

/** The distance a relief texel holds: 64 units over two bytes. */
export const depthOf = (r: vec4) => (r.x * 255 + r.y) * (64 / 255)

export const relief: Buffer = buffer({ once: true, filter: 'nearest' }, p => {
  const rd = bakedView(p.point)
  const rise = rd.y / rd.z
  const u = 0.5 + (0.5 * rd.x) / (rd.z * ACROSS)
  // The ridgeline over this column: a ray above it sees sky, one within a pixel of it a soft edge.
  const top = vec4(skyline.sample(vec2(u, 1))).x
  const cover = clamp((top - rise) * 1.5 * size.y * 1.4 + 0.5, 0, 1)
  if (cover <= 0) {
    return vec4(0)
  }
  // The nearest depth at which the land stands as high as the ray: halve the column ten times.
  const aim = min(rise, top - 0.0002)
  let near = 0
  let far = 1
  for (let i = 0; i < 10; i += 1) {
    const m = 0.5 * (near + far)
    if (vec4(skyline.sample(vec2(u, m))).x >= aim) {
      far = m
    } else {
      near = m
    }
  }
  // Then the true ground settles the last step between the two depths.
  let lo = (NEAREST * exp(near * DEPTHS)) / rd.z
  let hi = (NEAREST * exp(far * DEPTHS)) / rd.z
  for (let i = 0; i < 6; i += 1) {
    const m = 0.5 * (lo + hi)
    const pm = vec3(EYE + rd * m)
    if (pm.y - ground(pm.xz, 0) < 0) {
      hi = m
    } else {
      lo = m
    }
  }
  const at = 0.5 * (lo + hi)
  const pos = vec3(EYE + rd * at)

  const packed = clamp(at / 64, 0, 1) * 255

  return vec4(floor(packed) / 255, fract(packed), cover, canopy(pos.xz))
})

export const surface: Buffer = buffer({ once: true, filter: 'linear' }, p => {
  const r = vec4(relief.sample(p.uv))
  if (r.z <= 0) {
    return vec4(0)
  }
  const t = depthOf(r)
  const pos = vec3(EYE + bakedView(p.point) * t)
  const e = 0.002 * t + 0.001
  const dx = ground(vec3(pos - vec3(e, 0, 0)).xz, 1) - ground(vec3(pos + vec3(e, 0, 0)).xz, 1)
  const dz = ground(vec3(pos - vec3(0, 0, e)).xz, 1) - ground(vec3(pos + vec3(0, 0, e)).xz, 1)
  const n = vec3(normalize(vec3(dx, 2 * e, dz)))
  // How deep the water stands over its bed, 1 at 0.04 deep, as the flight's atlas keeps it.
  const under = flood(pos.xz) - bed(pos.xz, 0)

  return vec4(0.5 + 0.5 * n.x, 0.5 + 0.5 * n.z, under > 0.0005 ? clamp(under * 25, 0, 1) : fbm2(vec3(pos * 5).xz), forestCover(pos.xz, pos.y, n.y) * smoothstep(WATER + 0.02, WATER + 0.06, pos.y))
})
