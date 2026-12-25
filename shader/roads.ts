// The village's roads and fields, painted into the ground by both views' `landlight`. The coast road follows the lake's far
// shore and crosses the headland. The square lies before the town hall. One lane leads down to the pier, one runs along it, and one climbs to the church.
// `roster` stands the houses along the same lines.
import { abs, clamp, dot, floor, fract, length, max, min, mix, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { AUTUMN_GOLD, COLD, GREEN } from './seasons'
import { outOnHeadland, riverZ, widthAt } from './terrain'

/** The middle of the coast road at `x`. */
export const roadZ = (x: number) => riverZ(x) + (0.8 + 0.018 * sin(x * 2.6)) * widthAt(x)
/** How far `p` lies from the lane between two spots. */
const path = (p: vec2, a: vec2, b: vec2) => {
  const ab = vec2(b - a)

  return length(vec2(p - a - ab * clamp(dot(vec2(p - a), ab) / dot(ab, ab), 0, 1)))
}
/** x 1 on a road and 0 off it, y how much of the spot is village ground, where no tree stands. */
export const roads = (p: vec2) => {
  const off = min(min(abs(p.y - roadZ(p.x)), 0.012 + min(path(p, vec2(-1.95, 11.2), vec2(-1.8, 10.2)), min(path(p, vec2(-2.6, 10.68), vec2(-1.05, 10.5)), path(p, vec2(-1.3, 10.92), vec2(-1.2, 11.42))))), length(vec2(p.x * 0.3 + 0.6, p.y * 0.5 - 5.32)))

  return vec2(smoothstep(0.045, 0.025, off) * smoothstep(-6.5, -5.5, p.x), max(smoothstep(1.12, 0.985, outOnHeadland(p)), smoothstep(0.14, 0.08, off)))
}
/** The ground's own color with the village laid in, and in w how much of the spot is road, which is level across: hay fields in plots, some mown and some long, and the gravel of the roads. `grain` is the ground's fine noise. */
export const settled = (albedo: vec3, p: vec2, grain: number) => {
  const at = vec2(roads(p))
  const plot = fract(floor(p.x * 2.5) * 0.37 + floor(p.y * 3) * 0.6)
  const hay = vec3(mix(mix(vec3(0.1, 0.085, 0.05), mix(vec3(0.075, 0.125, 0.032), vec3(0.17, 0.16, 0.06), plot * plot), GREEN), vec3(0.17, 0.12, 0.05), AUTUMN_GOLD) * (0.8 + 0.4 * grain))

  return vec4(mix(mix(mix(albedo, hay, 0.85 * at.y), vec3(0.8, 0.85, 0.93), COLD * at.y), mix(vec3(0.27, 0.25, 0.2) * (0.8 + 0.4 * grain), vec3(0.5, 0.5, 0.5448), COLD), 0.9 * at.x), at.x)
}
