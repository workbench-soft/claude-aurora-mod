// The lake, the river and the waterfalls of the 2D view, painted by the flight's own `lakeAt` and `fallsOver`: ripples, the
// mirrored far shore, the glitter of the sun and the moon, ice in winter, and the falls after a storm. Water is soft, so it
// is drawn small each frame on the baked land's frame, and `landlight` lays it over the land.
//   waters: rgb the water's color times a, a how much of the ground it covers
import { atan, buffer, max, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { fallsOver } from '../shader/falls'
import { lakeAt } from '../shader/lake'
import { WATER } from '../shader/terrain'
import { depthOf, relief, surface } from './relief'
import { bakedView, EYE } from './terrain'

/** The sky straight overhead, as the flight's water reads it. */
export const OVERHEAD = skyColor(vec3(0, 1, 0))

export const waters: Buffer = buffer({ scale: 0.4, filter: 'linear' }, p => {
  const r = vec4(relief.sample(p.uv))
  if (r.z <= 0) {
    return vec4(0)
  }
  const rd = bakedView(vec2(p.uv * size))
  const t = depthOf(r)
  const pos = vec3(EYE + rd * t)
  const s = vec4(surface.sample(p.uv))
  const nx = s.x * 2 - 1
  const nz = s.y * 2 - 1
  let wet = vec4(0)
  // The water lies level at its own height: `surface` keeps its depth there in place of the ground's grain.
  if (pos.y < WATER + 0.012) {
    const cover = smoothstep(0, 0.35, s.z) * smoothstep(WATER + 0.012, WATER + 0.003, pos.y)
    wet = vec4(lakeAt(pos, t, rd, vec3(skyColor(rd)), s.z, 1.5 * atan(rd.x, rd.z)) * cover, cover)
  }

  return vec4(fallsOver(wet, pos, vec3(nx, sqrt(max(1 - nx * nx - nz * nz, 0)), nz), (t * rd.z) / (0.4 * size.y)))
})

/** The land with its water laid over it. */
export const wetted = (dry: vec3, uv: vec2) => {
  const wet = vec4(waters.sample(uv))

  return vec3(dry * (1 - wet.a) + wet.rgb)
}
