// The pines: each one stands on the land at its own spot, so the forest has
// depth, shrinks with distance and climbs the slopes to a ragged treeline.
// Drawn once into a buffer, slice by slice from far to near, and lit every frame.
//   pines: x cover, y distance, z shade of the needles, w side (-1 left, 1 right)
import { abs, buffer, clamp, exp, floor, fract, max, mix, pow, smoothstep, size, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { ELEV, NIGHT, SUN, SUN_COLOR } from './daylight'
import { fogAt } from './fog'
import { hash1, noise1, noise2, step01 } from './noise'
import { relief } from './relief'
import { AUTUMN_GOLD, SNOWLINE } from './seasons'
import { EYE, ground, view } from './terrain'

const SLICES = 16

export const pines: Buffer = buffer({ once: true, scale: 0.72, filter: 'linear', float: 16 }, p => {
  const rd = view(p.point)
  const land = vec4(relief.sample(p.uv))
  const reach = land.y > 0.5 ? land.x * rd.z : 1000
  const ax = rd.x / rd.z
  let out = vec4(0)
  for (let j = 0; j < SLICES; j += 1) {
    const k = SLICES - 1 - j
    const slice = 7.5 * pow(1.076, k)
    const cell = floor((ax * slice) / 0.1)
    // Three draws per tree: no two share a height, a width, a lean or a branch count.
    const a = hash1(cell * 1.37 + k * 17.3)
    const b = hash1(cell * 2.91 + k * 5.1)
    const c = hash1(cell * 4.73 + k * 9.7)
    const z = slice * (1 + (a - 0.5) * 0.045)
    if (z < reach + 0.3) {
      const at = vec2(((cell + 0.5 + (b - 0.5) * 0.5) * 0.1 * z) / slice, z)
      const base = ground(at, 0)
      const treeline = 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
      const grows = smoothstep(treeline, treeline - 0.45, base) * smoothstep(0.18, 0.4, noise2(vec2(at * 0.7 + vec2(3, 3))) + 0.3 * a)
      const tall = (0.14 + 0.2 * b * b + 0.06 * c) * mix(0.4, 1, grows)
      const y = EYE.y + (rd.y / rd.z) * z
      const up = (y - base + 0.02) / tall
      const dx = ax * z - at.x - (c - 0.5) * 0.06 * tall * clamp(up, 0, 1)
      const tier = fract(up * (5 + 9 * c) + b + 0.35 * noise1(up * 3 + cell))
      const branch = 0.75 + 0.5 * noise1(up * (9 + 8 * a) + cell * 31 + (dx > 0 ? 17 : 0))
      const taper = pow(clamp(1 - up, 0, 1), 0.7 + 0.5 * b)
      const half = tall * (0.19 + 0.1 * a) * taper * (0.72 + 0.28 * pow(1 - tier, 1.5)) * branch + tall * 0.012
      const edge = (2.5 * z) / (1.5 * size.y)
      const tree = smoothstep(half + edge, half - edge, abs(dx)) * step01(up) * step01(1 - up) * step01(grows - 0.15)
      if (tree > 0) {
        const needles = mix(1, 0.84, tier) * (0.8 + 0.4 * noise2(vec2(dx * 60 + cell * 7, y * 60))) * mix(0.6, 1.1, clamp(up, 0, 1)) * (0.75 + 0.5 * a)
        const mine = vec4(1, z, needles, clamp(dx / (half + 0.0001), -1, 1))
        out = vec4(mix(out, mine, out.x > 0 ? tree : 1))
        out = vec4(max(out.x, tree), out.yzw)
      }
    }
  }

  return out
})

/** Lights the pines by the hour and lays them over the scene, hazed and fogged by distance. */
export const shadePines = (under: vec3, uv: vec2, rd: vec3, haze: vec3, tint: vec3, skyAbove: vec3, X: number, Y: number) => {
  const tree = vec4(pines.sample(uv))
  const z = tree.y
  const y = EYE.y + (rd.y / rd.z) * z
  const at = vec2((rd.x / rd.z) * z, z)
  let needle = vec3(mix(vec3(0.012, 0.035, 0.022), vec3(0.03, 0.06, 0.03), noise2(vec2(at * 2))))
  // Larches among the pines turn gold in autumn; snow dusts the branches in winter.
  needle = vec3(mix(needle, vec3(0.2, 0.11, 0.02), AUTUMN_GOLD * step01(noise2(vec2(at * 1.7 + vec2(5, 5))) - 0.55)) * tree.z)
  const dusted = smoothstep(1.4, 0.8, SNOWLINE) * 0.55 * smoothstep(0.4, 0.7, noise2(vec2(X * 260, Y * 170)))
  needle = vec3(mix(needle, vec3(0.92, 0.95, 1), dusted))
  const facing = clamp(0.35 + 0.65 * tree.w * (SUN.x > 0 ? 1 : -1), 0, 1)
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * facing * 3 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 0.84 + sun + vec3(0.62, 0.7, 0.92) * 0.5 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  // Mist between the trees: even the near ones sit in the air, the far ones melt into it.
  col = vec3(mix(col, vec3(haze * 0.8), 0.08 + 0.92 * (1 - exp(-0.03 * z))))
  col = vec3(mix(col, tint, fogAt(y, z, at)))

  return vec3(mix(under, col, tree.x))
}
