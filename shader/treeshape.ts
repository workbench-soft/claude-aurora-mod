// The outline of one tree inside its card. Three kinds: the spruce, a narrow dark cone of drooping tiers,
// the pine, a bare trunk under a crown of flat pads of needles, and the larch, an airy cone that is bare in winter.
import { abs, clamp, dot, floor, fract, mix, pow, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import { hash1, noise1, noise2, step01 } from './noise'
import { COLD } from './seasons'

/** `a` is x across the card, y up it, z the tree's height, w its depth. `b` is three draws and the tree's number plus 5000 times its kind. */
export const drawTree = (a4: vec4, b4: vec4) => {
  const up = a4.y
  const tall = a4.z
  const z = a4.w
  const a = b4.x
  const b = b4.y
  const c = b4.z
  const kind = floor(b4.w / 5000 + 0.1)
  const cell = b4.w - kind * 5000
  const pine = kind > 0.5 && kind < 1.5 ? 1 : 0
  const larch = kind > 1.5 ? 1 : 0
  const dx = a4.x - (c - 0.5) * 0.06 * tall * clamp(up, 0, 1)
  const edge = (2.5 * z) / (1.5 * size.y)
  // Spruce and larch: a cone of tiers. The larch is wider, with fine ragged twigs.
  const tier = fract(up * mix(5 + 9 * c, 8 + 8 * c, larch) + b + 0.35 * noise1(up * 3 + cell))
  const side = dx > 0 ? 17 : 0
  const branch = mix(0.75 + 0.5 * noise1(up * (9 + 8 * a) + cell * 31 + side), 0.68 + 0.6 * noise1(up * (24 + 12 * a) + cell * 31 + side), larch)
  const taper = pow(clamp(1 - up, 0, 1), mix(0.75 + 0.5 * b, 0.95 + 0.3 * b, larch))
  const cone = tall * mix(0.16 + 0.08 * a, 0.19 + 0.07 * a, larch) * taper * mix(0.7, 0.8, larch) * (1 + mix(0.43, 0.25, larch) * pow(1 - tier, 1.5)) * branch + tall * 0.012
  // Pine: the nearest of four pads, each with its own place and size, so no two crowns match.
  const bare = 0.26 + 0.18 * b
  let best = 9
  let lift = 0
  for (let i = 0; i < 4; i += 1) {
    const h = hash1(cell * 0.37 + i * 7.31)
    const k = fract(h * 37.7)
    const q = vec2(
      (dx - tall * 0.2 * (k - 0.5) * (1.3 - 0.27 * i)) / (tall * (0.15 + 0.1 * h) * (1 - 0.15 * i)),
      (up - bare - (1 - bare) * (0.17 + 0.225 * i + 0.1 * (h - 0.5))) / ((1 - bare) * (0.15 + 0.06 * k)),
    )
    if (dot(q, q) < best) {
      best = dot(q, q)
      lift = q.y
    }
  }
  best += (noise2(vec2((dx / tall) * 15 + cell, up * 15 + cell * 0.3)) - 0.5) * 1.3
  const soft = (8 * edge) / tall
  const half = mix(cone, tall * 0.24, pine)
  // A larch is airy, and in winter only its trunk and twigs are left.
  const airy = 0.7 + 0.3 * smoothstep(0.25, 0.6, noise2(vec2(dx * 70 + cell, up * tall * 70)))
  const twigs = 0.75 * smoothstep(0.2, 0.06, tier) * smoothstep(0.3, 0.7, noise1(up * 60 + cell))
  const crown = mix(smoothstep(cone + edge, cone - edge, abs(dx)), smoothstep(1 + soft, 1 - soft, best), pine) * mix(1, mix(airy, twigs, COLD), larch)
  const trunk = tall * (0.011 + 0.006 * pine) * (1 - 0.5 * up)
  const stem = smoothstep(trunk + edge, trunk - edge, abs(dx)) * (pine + larch * COLD)
  const cover = clamp(crown + stem * (1 - crown), 0, 1) * step01(up) * step01(1 - up)
  const shade = mix(mix(1, 0.84, tier), 0.84 + 0.16 * clamp(lift, -1, 1), pine) * mix(1, 0.5, stem * (1 - crown))
  const needles = shade * (0.8 + 0.4 * noise2(vec2(dx * 60 + cell * 7, up * tall * 60 + cell))) * mix(0.6, 1.1, clamp(up, 0, 1)) * (0.75 + 0.5 * a)
  // Snow lies on the top of each tier or pad in the cold months.
  const ledge = mix(smoothstep(0.7, 0.2, tier), smoothstep(-0.2, 0.6, lift), pine)
  const snow = COLD * 0.55 * smoothstep(0.4, 0.7, noise2(vec2(dx * 45 + cell, up * tall * 28 + cell))) * ledge * crown

  // x depth, y the needles' shade, pushed past 1.4 under snow, z which side of the tree and its kind, all times cover.
  return vec4(vec4(z, needles * (1 - snow) + 8 * snow, (clamp(dx / (half + 0.0001), -1, 1) * 0.5 + 0.5) * 0.3 + kind * 0.35, 1) * cover)
}
