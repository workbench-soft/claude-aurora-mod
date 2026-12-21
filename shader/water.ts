// The lake and the waterfalls where each pixel's ray meets the land, drawn half size each frame: water is soft,
// and worked out here it costs the picture one lookup.
//   waters: rgb the water's color times a, a how much of the ground it covers
import { buffer, clamp, length, normalize, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { skyColor } from './atmosphere'
import { fallsOver } from './falls'
import { EYE, lens, PAN } from './flight'
import { lakeAt } from './lake'
import { land } from './land'
import { rockmap, roughly } from './rock'

export const waters: Buffer = buffer({ scale: 0.4, filter: 'linear' }, p => {
  const found = vec4(land.sample(p.uv, 0))
  if (found.y <= 0) {
    return vec4(0)
  }
  const ray = vec3(lens(p.point))
  const rd = vec3(normalize(ray))
  const pos = vec3(EYE + ray * (found.x / 1.5))
  // x and y the creased normal's x and z, w the forest, or minus the water's depth.
  const ground = vec4(rockmap.sample(p.uv, 0))
  let wet = vec4(0)
  // The lake lies below the camera, so it shows only under the horizon.
  if (p.uv.y < 0.3) {
    const depth = clamp(ground.w * -2.5, 0, 1)
    const cover = smoothstep(0, 0.35, depth)
    wet = vec4(lakeAt(pos, (found.x * length(ray)) / 1.5, rd, vec3(skyColor(rd)), depth, p.point.x / size.y + PAN) * cover, cover)
  }

  return vec4(fallsOver(wet, pos, vec3(roughly(ground)), found.x / (0.6 * size.y)))
})

/** The land with its water laid over it. */
export const wetted = (dry: vec3, uv: vec2) => {
  const wet = vec4(waters.sample(uv))

  return vec3(dry * (1 - wet.a) + wet.rgb)
}
