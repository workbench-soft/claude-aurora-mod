// The pines: each one stands on the land at its own spot, so the forest has
// depth, shrinks with distance and climbs the slopes to a ragged treeline.
// Drawn once into a buffer, slice by slice from far to near, and lit every frame by `pinelight`.
// Kept at full size in 8 bits, which every GPU smooths, so the crowns stay crisp.
//   pines: x cover, y distance / 32, z shade of the needles / 2 (off the trees: the shade at a tree's foot),
//          w how far below on the screen the tree's foot is, in screen heights * 4.5
import { abs, atan, buffer, clamp, cos, floor, fract, length, max, mix, pow, sin, smoothstep, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { heightAt } from './heightmap'
import { hash1, noise1, noise2, step01 } from './noise'
import { depthOf, relief } from './relief'
import { bakedView, EYE, TEXEL } from './terrain'

const SLICES = 16
/** The room each tree has, side to side. */
const SPACING = 0.13

export const pines: Buffer = buffer({ once: true, filter: 'linear' }, p => {
  const rd = bakedView(p.point)
  const land = vec4(relief.sample(p.uv))
  // Trees stand in rings round the camera, each a slice of the ground's distance, spaced along the ring by the arc between them.
  const flat = length(vec2(rd.xz))
  const reach = land.z > 0.5 ? depthOf(land) * flat : 1000
  const angle = atan(rd.x, rd.z)
  let out = vec4(0)
  let shade = 0
  for (let j = 0; j < SLICES; j += 1) {
    const k = SLICES - 1 - j
    const slice = 7.5 * pow(1.076, k)
    const cell = floor((angle * slice) / SPACING)
    // Three draws per tree: no two share a height, a width, a lean or a count of boughs.
    const a = hash1(cell * 1.37 + k * 17.3)
    const b = hash1(cell * 2.91 + k * 5.1)
    const c = hash1(cell * 4.73 + k * 9.7)
    const z = slice * (1 + (a - 0.5) * 0.045)
    if (z < reach + 0.3) {
      const place = ((cell + 0.5 + (b - 0.5) * 0.5) * SPACING) / slice
      const at = vec2(vec2(sin(place), cos(place)) * z)
      const base = heightAt(at)
      const treeline = 1.75 + 0.8 * (noise2(vec2(at * 0.45)) - 0.5)
      // No tree holds on a steep face: the forest keeps to ground it can stand on.
      const steep = abs(heightAt(vec2(at + vec2(0.2, 0))) - heightAt(vec2(at - vec2(0.2, 0)))) + abs(heightAt(vec2(at + vec2(0, 0.2))) - base)
      // Wide clearings, and about one tree in three left out, so the slope shows between the trees.
      const grows = smoothstep(treeline, treeline - 0.45, base) * smoothstep(0.22, 0.42, noise2(vec2(at * 0.5 + vec2(3, 3))) + 0.3 * a) * step01(hash1(cell * 7.13 + k * 3.7) - 0.3) * smoothstep(0.34, 0.16, steep)
      const tall = (0.22 + 0.3 * b * b + 0.1 * c) * mix(0.45, 1, grows)
      const y = EYE.y + (rd.y / flat) * z
      const up = (y - base + 0.02) / tall
      const dx = (angle - place) * z - (c - 0.5) * 0.05 * tall * clamp(up, 0, 1)
      // A soft round shade lies on the ground about the trunk's foot: that is what stands the tree on the land.
      shade = max(shade, smoothstep(1, 0.2, length(vec2(dx / (0.42 * tall), (up - 0.01) / 0.05))) * step01(grows - 0.15))
      // A spruce: boughs in tiers that droop outward, so the outline is a saw of hanging tips.
      const tiers = 7 + 6 * c
      // No two boughs hang alike: each side's tiers slip out of step and sag by their own amount.
      const slip = noise2(vec2(up * tiers * 0.6 + cell * 3, dx > 0 ? 3 : 9)) - 0.5
      const tier = fract((up + ((0.55 + 0.5 * a) * abs(dx)) / tall) * tiers + b + 1.4 * slip)
      const bough = 0.8 + 0.4 * noise1(up * tiers + cell * 31 + (dx > 0 ? 17 : 0))
      // The crown narrows again at its foot, so it ends in hanging tips and not in a flat cut.
      const crown = pow(clamp((1 - up) / 0.88, 0, 1), 1.05) * (0.35 + 0.65 * smoothstep(0.02, 0.2, up + 0.04 * (a - 0.5)))
      // The boughs hang almost to the ground; only a stub of trunk shows below them.
      const half = up > 0.05 ? tall * ((0.21 + 0.09 * a) * crown * (1 - 0.45 * tier) * bough + 0.008) : tall * 0.01
      const edge = 2 * z * TEXEL.x
      const shape = smoothstep(half + edge, half - edge, abs(dx)) * smoothstep(0, 0.03, up) * step01(1 - up) * step01(grows - 0.15)
      // Needles, not a cut-out: the heart is solid and the rim breaks up into sprays with sky between.
      const spray = smoothstep(0.3, 0.55, noise2(vec2((dx / tall) * 34 + cell * 5, up * 24 + a * 9)) + 1.9 * (1 - abs(dx) / (half + 0.0001)))
      const tree = shape * mix(1, spray, step01(up - 0.05))
      if (tree > 0) {
        // Each bough is lit on its top and dark where the one above hangs over it.
        const needles = mix(1.05, 0.7, smoothstep(0.2, 1, tier)) * mix(0.55, 1.15, smoothstep(0.2, 0.95, abs(dx) / (half + 0.0001))) * (0.8 + 0.4 * noise2(vec2(dx * 60 + cell * 7, y * 60))) * mix(0.65, 1.1, clamp(up, 0, 1)) * (0.75 + 0.5 * a)
        const mine = vec4(1, z / 32, needles * 0.5, ((up * tall) / z) * 6.75)
        out = vec4(mix(out, mine, out.x > 0 ? tree : 1))
        out = vec4(max(out.x, tree), out.yzw)
      }
    }
  }

  return vec4(out.xy, out.x > 0.02 ? out.z : shade, out.w)
})
