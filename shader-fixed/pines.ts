// The pines: each one stands on the land at its own spot, so the forest has
// depth, shrinks with distance and climbs the slopes to a ragged treeline.
// Drawn once into a buffer, slice by slice from far to near, and lit every frame.
// Kept at full size in 8 bits, which every GPU smooths, so the crowns stay crisp.
//   pines: x cover, y distance / 32, z shade of the needles / 2, w side (0 left, 1 right)
import { abs, buffer, clamp, exp, floor, fract, max, mix, pow, smoothstep, size, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { ELEV, NIGHT, SUN, SUN_COLOR } from './daylight'
import { fogAt } from './fog'
import { heightAt } from './heightmap'
import { hash1, noise1, noise2, step01 } from './noise'
import { relief } from './relief'
import { AUTUMN_GOLD, SNOWLINE } from './seasons'
import { bakedView, EYE } from './terrain'

const SLICES = 16
/** The room each tree has, side to side. */
const SPACING = 0.15

export const pines: Buffer = buffer({ once: true, filter: 'linear' }, p => {
  const rd = bakedView(p.point)
  const land = vec4(relief.sample(p.uv))
  const reach = land.y > 0.5 ? land.x * rd.z : 1000
  const ax = rd.x / rd.z
  let out = vec4(0)
  for (let j = 0; j < SLICES; j += 1) {
    const k = SLICES - 1 - j
    const slice = 7.5 * pow(1.076, k)
    const cell = floor((ax * slice) / SPACING)
    // Three draws per tree: no two share a height, a width, a lean or a count of boughs.
    const a = hash1(cell * 1.37 + k * 17.3)
    const b = hash1(cell * 2.91 + k * 5.1)
    const c = hash1(cell * 4.73 + k * 9.7)
    const z = slice * (1 + (a - 0.5) * 0.045)
    if (z < reach + 0.3) {
      const at = vec2(((cell + 0.5 + (b - 0.5) * 0.5) * SPACING * z) / slice, z)
      const base = heightAt(at)
      const treeline = 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
      // No tree holds on a steep face: the forest keeps to ground it can stand on.
      const steep = abs(heightAt(vec2(at + vec2(0.2, 0))) - heightAt(vec2(at - vec2(0.2, 0)))) + abs(heightAt(vec2(at + vec2(0, 0.2))) - base)
      const grows = smoothstep(treeline, treeline - 0.45, base) * smoothstep(0.18, 0.4, noise2(vec2(at * 0.7 + vec2(3, 3))) + 0.3 * a) * smoothstep(0.34, 0.16, steep)
      const tall = (0.3 + 0.3 * b * b + 0.1 * c) * mix(0.45, 1, grows)
      const y = EYE.y + (rd.y / rd.z) * z
      const up = (y - base + 0.02) / tall
      const dx = ax * z - at.x - (c - 0.5) * 0.05 * tall * clamp(up, 0, 1)
      // A spruce: boughs in tiers that droop outward, so the outline is a saw of hanging tips.
      const tiers = 7 + 6 * c
      // No two boughs hang alike: each side's tiers slip out of step and sag by their own amount.
      const slip = noise2(vec2(up * tiers * 0.6 + cell * 3, dx > 0 ? 3 : 9)) - 0.5
      const tier = fract((up + ((0.55 + 0.5 * a) * abs(dx)) / tall) * tiers + b + 1.4 * slip)
      const bough = 0.8 + 0.4 * noise1(up * tiers + cell * 31 + (dx > 0 ? 17 : 0))
      // The crown narrows again at its foot, so it ends in hanging tips and not in a flat cut.
      const crown = pow(clamp((1 - up) / 0.88, 0, 1), 0.85) * (0.35 + 0.65 * smoothstep(0.1, 0.3, up + 0.08 * (a - 0.5)))
      // Below the crown stands the bare trunk.
      const half = up > 0.12 ? tall * ((0.13 + 0.06 * a) * crown * (1 - 0.38 * tier) * bough + 0.008) : tall * 0.014
      const edge = (2 * z) / (1.5 * size.y)
      const tree = smoothstep(half + edge, half - edge, abs(dx)) * smoothstep(0, 0.03, up) * step01(1 - up) * step01(grows - 0.15)
      if (tree > 0) {
        // Each bough is lit on its top and dark where the one above hangs over it.
        const needles = mix(1, 0.86, smoothstep(0.2, 1, tier)) * mix(0.7, 1.05, smoothstep(0.2, 0.95, abs(dx) / (half + 0.0001))) * (0.8 + 0.4 * noise2(vec2(dx * 60 + cell * 7, y * 60))) * mix(0.65, 1.1, clamp(up, 0, 1)) * (0.75 + 0.5 * a)
        const mine = vec4(1, z / 32, needles * 0.5, 0.5 + 0.5 * clamp(dx / (half + 0.0001), -1, 1))
        out = vec4(mix(out, mine, out.x > 0 ? tree : 1))
        out = vec4(max(out.x, tree), out.yzw)
      }
    }
  }

  return out
})

/** Lights the pines by the hour and lays them over the scene, hazed and fogged by distance. */
export const shadePines = (under: vec3, uv: vec2, rd: vec3, haze: vec3, tint: vec3, skyAbove: vec3, X: number, Y: number) => {
  const kept = vec4(pines.sample(uv))
  const tree = vec4(kept.x, 0, kept.z * 2, kept.w * 2 - 1)
  const z = max(kept.y * 32, 7)
  const y = EYE.y + (rd.y / rd.z) * z
  const at = vec2((rd.x / rd.z) * z, z)
  let needle = vec3(mix(vec3(0.01, 0.045, 0.024), vec3(0.03, 0.09, 0.036), noise2(vec2(at * 2))))
  // Larches among the pines turn gold in autumn; snow dusts the branches in winter.
  needle = vec3(mix(needle, vec3(0.2, 0.11, 0.02), AUTUMN_GOLD * step01(noise2(vec2(at * 1.7 + vec2(5, 5))) - 0.55)) * tree.z)
  // The snow lies on the tree itself, in soft patches a branch wide, heavier on the side facing up.
  const dusted = smoothstep(1.4, 0.8, SNOWLINE) * 0.3 * smoothstep(0.4, 0.85, noise2(vec2(at.x * 5, y * 3.5))) * smoothstep(0.35, 0.9, tree.z)
  needle = vec3(mix(needle, vec3(0.92, 0.95, 1), dusted))
  const facing = clamp(0.35 + 0.65 * tree.w * (SUN.x > 0 ? 1 : -1), 0, 1)
  const line = mix(3.8, -1, smoothstep(-0.02, 0.25, ELEV))
  const lit = smoothstep(line, line + 0.9, y) * smoothstep(-0.035, 0.01, ELEV)
  const sun = vec3(SUN_COLOR * facing * 3 * lit * (0.35 + 0.65 * smoothstep(0, 0.2, ELEV)))
  let col = vec3(needle * (pow(skyAbove, vec3(2.2)) * 0.84 + sun + vec3(0.5, 0.62, 0.9) * 0.16 * NIGHT))
  col = vec3(pow(vec3(1 - exp(vec3(col * -1.5))), vec3(0.4545)))
  // Mist between the trees: even the near ones sit in the air, the far ones melt into it.
  col = vec3(mix(col, vec3(haze * 0.8), 0.04 + 0.7 * (1 - exp(-0.025 * z))))
  col = vec3(mix(col, tint, fogAt(y, z, at)))

  return vec3(mix(under, col, tree.x))
}
