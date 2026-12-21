// Two small sailing boats that cross the lake and turn back, each with its wavering mirror image under it.
// Each is one card drawn into the trees' picture before the trees, side on to the camera and narrower
// when it looks along their course. `pinelight` lights them. They are laid up in winter.
import { abs, clamp, cos, dot, floor, max, mix, pow, shapes, sin, size, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { T } from './daylight'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { land } from './land'
import { pines } from './pines'
import { COLD } from './seasons'
import { riverZ, WATER } from './terrain'

/** A boat seen side on: `p` in world units from the middle of its waterline, the bow toward +x, `e` the blur of one pixel. x its shade, dark hull to pale sail, y its cover. */
const boatShape = (p: vec2, e: number) => {
  const rise = clamp(p.y / 0.024, 0, 1)
  const hull = smoothstep(e, -e, abs(p.x - 0.004 - 0.012 * rise) - 0.066 * (0.7 + 0.3 * rise)) * smoothstep(-e, e, p.y) * smoothstep(e, -e, p.y - 0.024)
  const mast = smoothstep(e, -e, abs(p.x - 0.006) - 0.0022) * step(0.024, p.y) * smoothstep(e, -e, p.y - 0.2)
  const t = clamp((p.y - 0.04) / 0.15, 0, 1)
  const jt = clamp((p.y - 0.034) / 0.14, 0, 1)
  const main = smoothstep(-e, e, p.y - 0.04) * smoothstep(e, -e, p.y - 0.19) * smoothstep(e, -e, p.x - 0.002) * smoothstep(-e, e, p.x + 0.072 * pow(1 - t, 0.8))
  const jib = smoothstep(-e, e, p.y - 0.034) * smoothstep(e, -e, p.y - 0.174) * smoothstep(-e, e, p.x - 0.011) * smoothstep(e, -e, p.x - 0.011 - 0.052 * (1 - jt))
  const sail = max(main, jib)
  const wood = mix(0.82 * smoothstep(0.017, 0.02, p.y), 0.12, mast)
  const cloth = (0.8 + 0.2 * smoothstep(-0.07, 0.01, p.x)) * (0.96 + 0.04 * sin(p.y * 260))

  return vec2(mix(wood, cloth, sail), max(max(hull, mast), sail))
}

export const fleet = shapes(
  { count: 4, instances: 2, cover: 0.02, draw: 'strip', into: pines, blend: 'over', clear: true },
  (vertex, instance) => {
    // Each sails to and fro along the river's line, one on each side of it.
    const turn = T * 0.02 + instance * 2.4
    const bx = -2.5 + 2.3 * sin(turn)
    const rel = vec3(vec3(bx, WATER, riverZ(bx) - 0.3 + 0.75 * instance) - EYE)
    const depth = dot(rel, AHEAD)
    const x = ((vertex % 2) * 2 - 1) * 0.09
    const y = mix(-0.14, 0.21, floor(vertex / 2))

    return {
      at: vec4(((dot(rel, RIGHT) + x * max(abs(RIGHT.x), 0.35)) * 3 * size.y) / size.x, ((rel.y + y) * 1.5 - (0.5 - HORIZON) * depth) * 2, 0, depth),
      a: vec4(x * (cos(turn) < 0 ? -1 : 1), y, depth, 0),
      b: vec4(0),
      hide: depth < 0.3 || COLD > 0.98,
    }
  },
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))
    const depth = spot.a.z
    const below = spot.a.y < 0 ? 1 : 0
    // Under the waterline the boat stands on its head, squashed and wavering.
    const at = vec2(spot.a.y < 0 ? vec2(spot.a.x + 0.004 * sin(spot.a.y * 500 + T * 3), spot.a.y * -1.5) : vec2(spot.a.xy))
    const boat = vec2(boatShape(at, ((depth * 1.2) / (0.9 * size.y)) * (1 + below)))
    // The mirror image lies on water nearer than the boat, and fades away from the hull.
    const clear = behind.y < 0.5 || behind.x > depth - 0.2 - 0.12 * depth * below ? 1 : 0

    return vec4(vec4(depth, boat.x * mix(1, 0.5, below), 2.25, 1) * (boat.y * (1 - COLD) * clear * mix(1, 0.5 * smoothstep(0.2, 0, at.y), below)))
  },
)
