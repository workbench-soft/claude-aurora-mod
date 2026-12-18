// Marches the terrain once, at start and on resize, and keeps what lighting needs
// in two buffers, so the sun can move every frame without marching again.
//   relief: x distance, y how much of the pixel the land covers, z canopy, w grain
//   surface: x and y the normal's x and z, z height, w forest cover
import { buffer, clamp, max, normalize, size, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { forestCover, canopy } from './forest'
import { fbm2 } from './noise'
import { EYE, FAR, ground, view } from './terrain'

export const relief: Buffer = buffer({ once: true, scale: 0.72, filter: 'linear', float: 16 }, p => {
  const rd = view(p.point)
  // A pixel's width at distance 1, doubled, for soft edges where a ray only grazes a ridge.
  const width = 2 / (1.5 * size.y)
  let t = 0.6
  let last = t
  let hit = 0
  let nearest = 1000
  let atNearest = 0
  let lastGap = 1000
  for (let j = 0; j < 2; j += 1) {
    for (let i = 0; i < 48; i += 1) {
      if (hit < 0.5 && t < FAR) {
        const pos = vec3(EYE + rd * t)
        const gap = pos.y - ground(pos.xz, 0)
        lastGap = gap
        const miss = gap / (width * t)
        if (miss < nearest) {
          nearest = miss
          atNearest = t
        }
        if (gap < 0.0008 * t) {
          hit = 1
        } else {
          last = t
          // Short steps near the surface, so a thin crest is not stepped over.
          t += max(0.003 * t, 0.3 * gap)
        }
      }
    }
  }
  // A ray that ran out of steps still hugging a slope has hit it. One that grazed a crest
  // and flew on keeps its soft edge instead.
  if (hit < 0.5 && t < FAR && (nearest > 1 || lastGap < 6 * width * t)) {
    hit = 1
  }
  const cover = hit > 0.5 ? 1 : clamp(1 - nearest, 0, 1)
  if (cover <= 0) {
    return vec4(FAR, 0, 0, 0)
  }
  // Bisect between the last step above ground and the first below it.
  let lo = last
  let hi = t
  for (let i = 0; i < 6; i += 1) {
    const m = 0.5 * (lo + hi)
    const pm = vec3(EYE + rd * m)
    if (pm.y - ground(pm.xz, 0) < 0) {
      hi = m
    } else {
      lo = m
    }
  }
  const at = hit > 0.5 ? 0.5 * (lo + hi) : atNearest
  const pos = vec3(EYE + rd * at)

  return vec4(at, cover, canopy(pos.xz), fbm2(vec3(pos * 5).xz))
})

export const surface: Buffer = buffer({ once: true, scale: 0.72, filter: 'linear', float: 16 }, p => {
  const r = vec4(relief.sample(p.uv))
  if (r.y <= 0) {
    return vec4(0)
  }
  const pos = vec3(EYE + view(p.point) * r.x)
  const e = 0.002 * r.x + 0.001
  const dx = ground(vec3(pos - vec3(e, 0, 0)).xz, 1) - ground(vec3(pos + vec3(e, 0, 0)).xz, 1)
  const dz = ground(vec3(pos - vec3(0, 0, e)).xz, 1) - ground(vec3(pos + vec3(0, 0, e)).xz, 1)
  const n = vec3(normalize(vec3(dx, 2 * e, dz)))

  return vec4(n.x, n.z, pos.y, forestCover(pos.xz, pos.y, n.y))
})
