// The near land's surface, worked out every frame under half size from two reads of `rockTile`: `md` for
// ribs and joints, `bd` along the beds. Each read picks a smaller copy of the tile by distance, so the
// detail fades with no shimmer. A read at a worked out place is dear in the picture, so the ground is
// looked up in the atlas here too and the picture reads this buffer once.
//   rockmap: x and y the creased normal's x and z, z how light the rock is, mixed toward 2 by the snow's ramp, w the forest cover from the atlas
import { buffer, clamp, dot, length, log, max, mix, normalize, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { atlasAt, lie } from './atlas'
import { EYE, lens } from './flight'
import { land } from './land'
import { noise2 } from './noise'
import { rockTile, TILE } from './rocktile'
import { SNOWLINE } from './seasons'

const SCALE = 0.42
/** One read of the tile, `span` world units to a tile. The smaller copy is picked by how many of the tile's texels one texel of this buffer covers at the distance `t`. */
const tileAt = (q: vec2, span: number, t: number) =>
  vec4(rockTile.sample(vec2(q / span), log(max((t * TILE) / (span * 1.5 * size.y * SCALE), 0.001)) * 1.4427 - 0.5))
/** The slope the reads add to the land: ribs and joints, and ledges along the beds on steep faces. Far off it eases. */
const relief = (md: vec4, bd: vec4, t: number, steep: number) => {
  const middle = mix(0.35, 1, 1 - smoothstep(5, 16, t))
  const ribs = vec3(vec3(md.x * 0.8 + md.y * 0.6, 0, md.y * 0.8 - md.x * 0.6) * (0.06 / 1.1))
  const ledges = vec3(vec3(0.8, 0, 0.6) * (bd.x * 0.12) + vec3(0.22, 1, -0.13) * bd.y)

  return vec3((ribs + ledges * ((0.009 / 0.5) * steep * mix(0.3, 1, smoothstep(0.35, 0.6, md.w)))) * middle)
}
/** How light the bare rock is: pale and dark beds, dark joints, wet streaks down steep faces, even scree on the middle slopes. */
const rockTone = (md: vec4, bd: vec4, patch: number, steep: number, scree: number) => {
  const beds = smoothstep(0.2, 0.8, patch + 0.5 * (md.w - 0.5) + 0.2 * steep * (bd.w - 0.5) + 0.1 * steep * (bd.z - 0.4))
  const joints = mix(0.5 + 0.25 * steep, 1, smoothstep(0, 0.3, md.z))
  const streaks = 1 - 0.45 * steep * smoothstep(0.52, 0.7, md.w) * smoothstep(0.3, 0.6, patch)

  return mix(mix(0.42, 1, beds) * joints * streaks, 0.9 + 0.4 * bd.w, 0.7 * scree)
}
/**
 * Snow: on ledges and gentle ground above the season's line, lower in the joints, with a ragged edge.
 * A wide ramp, not the edge itself: the picture cuts the edge from it at its own size, so it doesn't show this buffer's texels.
 */
const snowOn = (md: vec4, bd: vec4, patch: number, up: number, height: number) => {
  const hold = smoothstep(0.36, 0.74, up + 0.25 * (md.w - 0.5))
  const lift = 0.5 * (patch - 0.5) + 0.25 * (md.w - 0.5) + 0.35 * (1 - smoothstep(0.05, 0.35, md.z))

  return clamp((hold * smoothstep(SNOWLINE - 0.15, SNOWLINE + 0.55, height + lift) + 0.16 * (bd.w - 0.5) - 0.19) / 0.38, 0, 1)
}
/** A slow noise shared by the buffer and the picture: where the grass ends, where the rock turns warm. */
export const patchAt = (xz: vec2) => noise2(vec2(xz * 0.55))
/** Grass on gentle ground below the heights, with a ragged upper edge. */
export const meadowOn = (up: number, height: number, patch: number) =>
  smoothstep(0.72, 0.88, up + 0.14 * (patch - 0.5)) * smoothstep(2.3, 1.3, height + 0.6 * (patch - 0.5))

export const rockmap: Buffer = buffer({ scale: SCALE, filter: 'linear', float: 16 }, p => {
  const ray = vec3(lens(p.point))
  const depth = land.sample(p.uv, 0).x
  const pos = vec3(EYE + ray * (depth / 1.5))
  const t = (depth * length(ray)) / 1.5
  const ground = vec4(lie(vec4(atlasAt(vec2(pos.xz)))))
  const steep = smoothstep(0.8, 0.45, ground.y)
  const patch = patchAt(vec2(pos.xz))
  const md = vec4(tileAt(vec2(0.8 * pos.x - 0.6 * pos.z, 0.6 * pos.x + 0.8 * pos.z), 1.1, t))
  // The beds: x along them, y across. They dip to the north west and bend with the slow noise.
  const bd = vec4(tileAt(vec2(dot(vec2(pos.xz), vec2(0.8, 0.6)) * 0.12, pos.y + 0.22 * pos.x - 0.13 * pos.z + 0.5 * patch), 0.5, t))
  const scree = smoothstep(0.5, 0.62, ground.y) * smoothstep(0.86, 0.74, ground.y) * smoothstep(0.35, 0.55, patch + 0.3 * (md.w - 0.5))
  const slope = vec3(relief(md, bd, t, steep) * ((1 - 0.85 * meadowOn(ground.y, pos.y, patch)) * (1 - 0.6 * scree)))
  const rough = vec3(normalize(ground.xyz - (slope - ground.xyz * dot(ground.xyz, slope))))
  const snow = snowOn(md, bd, patch, mix(ground.y, rough.y, 0.4), pos.y)
  // Snow smooths the creases, under the edge the picture will cut.
  const n = vec3(normalize(mix(rough, ground.xyz, 0.75 * smoothstep(0.45, 0.82, snow))))

  return vec4(n.x, n.z, mix(rockTone(md, bd, patch, steep, scree), 2, snow), ground.w)
})
/** The creased normal from a read of `rockmap`. */
export const roughly = (r: vec4) => vec3(normalize(vec3(r.x, sqrt(max(1 - r.x * r.x - r.y * r.y, 0.01)), r.y)))
