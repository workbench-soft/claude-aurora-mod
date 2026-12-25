// Three small sailing boats that tack round the lake, and four more with red and blue hulls on the river east of the lake, each on its own loop and at its own pace, rocking on the swell,
// with a wavering mirror image under it. `crowd` draws each as one card, side on to the camera and narrower when it
// sails toward it or away. `pinelight` lights them. They are laid up in winter.
// The river's boats are placed in `cast`.
import { abs, clamp, cos, max, mix, pow, sin, size, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Spot } from 'claude-code/shader'
import { T } from './daylight'
import { code } from './figure'
import { COLD } from './seasons'
import { WATER } from './terrain'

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

/** Where boat `i` is on the lake and which way it sails: each loops round its own ellipse, the last one the other way about. */
export const sail = (i: number) => {
  const way = i > 1.5 ? -1 : 1
  const turn = way * T * (0.045 + 0.012 * i) + i * 2.1
  const r = vec2(1.45 - 0.3 * i, 0.8 - 0.15 * i)
  const at = vec3(-2.6 + 0.25 * i + r.x * cos(turn), WATER + 0.004 * sin(T * 1.7 + i * 2), 9.55 + r.y * sin(turn))

  return vec4(at, turn)
}
/** Its heading on the water, from the turn `sail` gave. */
export const sailing = (i: number, turn: number) => vec2(vec2(-(1.45 - 0.3 * i) * sin(turn), (0.8 - 0.15 * i) * cos(turn)) * (i > 1.5 ? -1 : 1))

/** One boat's card, `p` in world units from the middle of its waterline, `behind` the land at the pixel. */
export const paintBoat = (spot: Spot, p: vec2, behind: vec4) => {
  const depth = spot.a.z
  const below = p.y < 0 ? 1 : 0
  // Under the waterline the boat stands on its head, squashed and wavering.
  const at = vec2(p.y < 0 ? vec2(p.x + 0.004 * sin(p.y * 500 + T * 3), p.y * -1.5) : vec2(p))
  const boat = vec2(boatShape(at, ((depth * 1.2) / (0.9 * size.y)) * (1 + below)))
  // The mirror image lies on water nearer than the boat, and fades away from the hull.
  const clear = 1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(-0.05, 0.05, depth - 0.2 - 0.12 * depth * below - behind.x)

  // A river boat gives its hull's paint in the pose: its hull and mast then take that paint, as the figures do.
  const paint = spot.b.x > 0.5 && boat.x < 0.5

  return vec4(vec4(depth, paint ? code(spot.b.x, 0.5 - 0.3 * below) : boat.x * mix(1, 0.5, below), paint ? 2.9 : 2.6, 1) * (boat.y * (1 - COLD) * clear * mix(1, 0.5 * smoothstep(0.2, 0, at.y), below)))
}
