// Finds the land under every pixel once, at start and on resize, at full size, and keeps what lighting needs
// in two buffers, so the sun can move every frame without looking again.
//   relief: x distance, y how much of the pixel the land covers, z canopy, w grain
//   surface, in 8 bits: x and y the normal's x and z from 0 to 1, w forest cover
import { buffer, clamp, exp, min, normalize, size, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { forestCover, canopy } from './forest'
import { ACROSS, DEPTHS, NEAREST, skyline } from './heightmap'
import { fbm2 } from './noise'
import { bakedView, EYE, FAR, ground } from './terrain'

export const relief: Buffer = buffer({ once: true, filter: 'linear', float: 16 }, p => {
  const rd = bakedView(p.point)
  const rise = rd.y / rd.z
  const u = 0.5 + (0.5 * rd.x) / (rd.z * ACROSS)
  // The ridgeline over this column: a ray above it sees sky, one within a pixel of it a soft edge.
  const top = vec4(skyline.sample(vec2(u, 1))).x
  const cover = clamp((top - rise) * 1.5 * size.y * 1.4 + 0.5, 0, 1)
  if (cover <= 0) {
    return vec4(FAR, 0, 0, 0)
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

  return vec4(at, cover, canopy(pos.xz), fbm2(vec3(pos * 5).xz))
})

export const surface: Buffer = buffer({ once: true, filter: 'linear' }, p => {
  const r = vec4(relief.sample(p.uv))
  if (r.y <= 0) {
    return vec4(0)
  }
  const pos = vec3(EYE + bakedView(p.point) * r.x)
  const e = 0.002 * r.x + 0.001
  const dx = ground(vec3(pos - vec3(e, 0, 0)).xz, 1) - ground(vec3(pos + vec3(e, 0, 0)).xz, 1)
  const dz = ground(vec3(pos - vec3(0, 0, e)).xz, 1) - ground(vec3(pos + vec3(0, 0, e)).xz, 1)
  const n = vec3(normalize(vec3(dx, 2 * e, dz)))

  return vec4(0.5 + 0.5 * n.x, 0.5 + 0.5 * n.z, 0, forestCover(pos.xz, pos.y, n.y))
})
