// The outline of one tree inside its card. Six kinds: the spruce, a narrow dark cone of drooping tiers, the pine,
// a bare trunk under pads of needles, the larch, an airy cone, the slim birch, the wide broadleaf, and the dead snag.
import { abs, clamp, dot, floor, fract, max, min, mix, pow, size, smoothstep, vec2, vec4 } from 'claude-code/shader'
import { hash1, noise1, noise2, step01 } from './noise'
import { sideLight } from './treekind'

/** How much of a pattern to keep at depth `z`: one whose period is under 3 of the trees' texels (2 points each) fades to its mean,
 * so it can't shimmer as the camera flies. */
const keep = (period: number, z: number) => smoothstep(3 * z, 6 * z, period * 1.5 * size.y)

/** `a4` is x across the card, y up it, z the tree's height, w its depth. `b4` is x a draw, w the tree's number plus 12000 times its kind.
 * `cold` is how wintry it is: the flight gives the season's, the 2D view, which draws its trees once, 0. */
export const drawTree = (a4: vec4, b4: vec4, cold: number) => {
  const up = a4.y
  const tall = a4.z
  const z = a4.w
  const b = b4.x
  const kind = floor(b4.w / 12000 + 0.1)
  const cell = b4.w - kind * 12000
  const a = hash1(cell * 0.73 + 3.1)
  const c = fract(a * 57 + cell * 0.14)
  const pine = kind === 1 ? 1 : 0
  const birch = kind === 3 ? 1 : 0
  const broad = kind === 4 ? 1 : 0
  const leafy = birch + broad
  // In the cold a larch, a birch and a broadleaf keep their shape and stand white with hoarfrost. Only the dead snag is bare.
  const larch = kind === 2 || kind > 4.5 ? 1 : 0
  const bare = kind > 4.5 ? 1 : 0
  const frost = kind > 1.5 && kind < 4.5 ? cold : 0
  const pads = pine + leafy
  const dx = a4.x - (c - 0.5) * 0.06 * tall * clamp(up, 0, 1)
  // The outline's soft edge: 2.5 pixels near, wider far off, so a far tree is no crisp cut-out.
  const edge = ((2.5 * z) / (1.5 * size.y)) * (1 + 0.8 * smoothstep(7, 22, z))
  // Spruce and larch: a cone of tiers. The larch is wider, with fine ragged twigs.
  // The tiers, the ragged rim and the needles fade out together as the tree gets small.
  const coarse = keep(tall / 15, z)
  // One noise sample per lane: tiers, branches, snow and grass at the foot.
  const grain = vec4(noise1(vec4(up * 3 + cell, up * mix(9 + 8 * a, 24 + 12 * a, larch) + cell * 31 + (dx > 0 ? 17 : 0),
    up * tall * 28 + dx * 45 + cell, (a4.x / tall) * mix(60, 9, cold) + cell * 3)))
  const tier = mix(0.5, fract(up * mix(5 + 9 * c, 8 + 8 * c, larch) + b + 0.35 * grain.x), coarse)
  const branch = mix(0.75, 0.68, larch) + mix(0.5, 0.6, larch) * grain.y
  const taper = pow(clamp(1 - up, 0, 1), mix(0.75 + 0.5 * b, 0.95 + 0.3 * b, larch))
  const cone = tall * mix(0.19 + 0.08 * a, 0.19 + 0.07 * a, larch) * taper * mix(0.7, 0.8, larch) * (1 + mix(0.43, 0.25, larch) * pow(1 - tier, 1.5)) * branch + tall * 0.012
  // Pine, birch and broadleaf: the nearest of four pads, each with its own place and size. The birch is slim, the broadleaf round.
  const trunk0 = mix(0.26 + 0.18 * b, 0.16 + 0.12 * b, leafy)
  const reach = 0.2 + 0.14 * broad - 0.09 * birch
  const x = dx / tall
  const y = (up - trunk0) / (1 - trunk0)
  const radii = vec2(1 + 0.6 * broad - 0.35 * birch, 1 + 0.35 * birch + 0.7 * broad)
  let best = 9
  let lift = 0
  for (let i = 0; i < 4; i += 1) {
    const h = fract(a * 23 + c * 3.1 + i * 0.62)
    const k = fract(h * 38)
    const q = vec2(vec2(x - reach * (k - 0.5) * (1.3 - 0.27 * i), y - mix(0.17, 0.3, broad) - mix(0.22, 0.15, broad) * i - 0.1 * (h - 0.5)) /
      (radii * vec2((0.15 + 0.1 * h) * (1 - 0.15 * i), 0.15 + 0.06 * k)))
    const d = dot(q, q)
    if (d < best) {
      best = d
      lift = q.y
    }
  }
  // The pads of a crown stay inside one round dome that fits the card, so no pad is cut off square.
  const dome = vec2(x / 0.38, (y - 0.56) / 0.33)
  best = max(best, pads * dot(dome, dome))
  let edges = vec2(0)
  for (let j = 0; j < 2; j += 1) {
    const point = j < 1 ? vec2(x * 15 + cell, up * 15 + cell * 0.3) : vec2(dx * 60 + cell * 7, up * tall * 60 + cell)
    edges = vec2(edges.y, mix(0.5, noise2(point), coarse))
  }
  const rag = edges.x
  best += (rag - 0.5) * mix(1.3, 1.5, broad)
  const soft = (8 * edge) / tall
  const half = mix(cone, tall * (0.24 + 0.1 * broad - 0.07 * birch), pads)
  // A larch is airy. A bare tree keeps its trunk under a thin haze of fine twigs, thicker toward the middle.
  const fine = edges.y
  const airy = 0.7 + 0.3 * smoothstep(0.25, 0.6, fine)
  const twigs = (0.5 + 0.4 * smoothstep(0.35, 0.65, rag)) * (0.5 + 0.5 * (1 - abs(dx) / (half + 0.0001)))
  // The lowest boughs hang ragged and lift toward the rim, so the cone has no flat cut at its foot.
  const rim = abs(dx) / (cone + 0.0001)
  const hem = 0.015 + 0.07 * rag + 0.05 * rim * rim
  const crown = mix(smoothstep(cone + edge, cone - edge, abs(dx)) * smoothstep(hem - 0.012, hem + 0.012, up), smoothstep(1 + soft, 1 - soft, best), pads) * mix(kind === 2 ? airy : 1, twigs, bare) * mix(1, 0.8 + 0.2 * smoothstep(0.3, 0.6, rag), frost)
  // The trunk flares where it meets the ground.
  const trunk = tall * (0.011 + 0.006 * pine + 0.004 * broad) * (1 - 0.5 * up) * (1 + 1.6 * smoothstep(0.08, 0, up))
  const stem = smoothstep(trunk + edge, trunk - edge, abs(dx)) * (1 - 0.45 * bare)
  const cover = clamp(crown + stem * (1 - crown), 0, 1) * step01(up) * step01(1 - up)
  const shade = mix(mix(1.1, 0.62, tier), (0.8 + 0.3 * clamp(lift, -1, 1)) * mix(1, 0.55 + 0.9 * rag, leafy), pads) * mix(1, 0.5, stem * (1 - crown))
  const needles = shade * (0.8 + 0.4 * fine) * mix(0.6, 1.1, clamp(up, 0, 1)) * (0.62 + 0.76 * a) * mix(0.72, 1.1, clamp(rim, 0, 1))
  // By day the side toward the sun is lighter. It goes into the shade, which blends cleanly where two trees overlap.
  const sunny = min(needles * sideLight(clamp(dx / (half + 0.0001), -1, 1)), 1.4)
  // Snow lies on the top of each tier or pad in the cold months.
  const ledge = mix(smoothstep(0.7, 0.2, tier), smoothstep(-0.2, 0.6, lift), pads) * (1 - 0.6 * bare)
  const snow = max(cold * 0.55 * smoothstep(0.4, 0.7, grain.z) * ledge, frost * (0.45 + 0.4 * smoothstep(0.3, 0.7, rag))) * crown

  // A birch trunk is white with dark marks: it goes half way down the snow lane.
  const bark = birch * stem * (1 - crown) * smoothstep(0.35, 0.45, fine)

  // A tuft of grass overlaps the foot, a mound of snow in the cold, so the tree grows out of the land: a low lens with a soft lower edge.
  const out = a4.x / (0.2 * tall)
  const lens = max(1 - out * out, 0)
  const blade = grain.w
  const top = 0.012 + 0.035 * lens + mix(0.05, 0.012, cold) * lens * blade
  const tuft = smoothstep(top + edge / tall, top - edge / tall, up) * smoothstep(-0.05 * lens - 0.012, -0.02 * lens, up) > 0.5 && abs(out) < 1 ? 1 : 0
  const blades = mix(0.5 + 0.7 * blade, 7.5, cold)

  // The colour slots in z run spruce, pine, broadleaf, larch, birch, tuft, snag.
  return vec4(vec4(z, mix(mix(sunny * (1 - snow) + 8 * snow, 4.6, bark), blades, tuft), 0.15 + mix(kind + larch + birch - 2 * broad, 5, tuft) * 0.35, 1) * max(cover, tuft))
}
