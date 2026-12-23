// The land, and the one place to change it. Every other engine reads `ground` (height at a point),
// so a new terrain is a new `dry` here: the march, the light, the forest and the snow follow it. The 2D view (`shader-fixed/`)
// reads this same file, so both views stand on one land.
// A river valley is carved across it and flooded to a level lake. Mountains stand all round home, and behind it,
// to the south, a deep valley after Yosemite runs between granite walls to a dome at its head.
import { abs, clamp, dot, exp, fract, length, max, mix, pow, sin, smoothstep, vec2 } from 'claude-code/shader'
import { eroded, ridged } from './noise'

/** Low near the camera, full height in the middle distance, gone past it: the far ranges are `ranges`. */
const shape = (z: number) => mix(0.1, 1, smoothstep(1, 16, z)) * (1 - smoothstep(25, 31, z))

/** The middle of the valley behind home, as x, `s` units behind it: the gorge's walls, the river, the village and its boats follow it. */
export const midline = (s: number) => 0.9 * sin(s * 0.23 + 1.3) + 0.35 * sin(s * 0.61)
/** A bump 1 at `s` = `at`, gone `wide` either side. */
const bump = (s: number, at: number, wide: number) => exp(-((s - at) * (s - at)) / (wide * wide))

/** The valley behind home, after Yosemite. A meadow floor winds south between granite walls that rise from scree fans in
 * ledges cut by grooves. A great prow juts from the west wall, a row of spires stands out from the east one, side canyons
 * notch both, and hanging valleys dip the rims. High ridged shoulders climb past the rims into the snow, and a dome cut on its
 * home face closes the head. `rough` is the hills' noise, so the rims are ragged. No face is steeper than about 4.5 to 1,
 * and every part joins its neighbours smoothly: a sheer face shimmers as the camera turns, since each column of the picture
 * finds its top at a different point on it each frame. */
const gorge = (p: vec2, rough: number) => {
  const s = -p.y
  const side = p.x - midline(s)
  const east = smoothstep(-0.6, 0.6, side)
  const prow = bump(s, 9, 1.8) * (1 - east)
  const canyon = 0.75 * (bump(s, 16.5, 1.4) * east + bump(s, 20.5, 1.5) * (1 - east))
  // How far into the wall: buttresses jut and bays cut back along the foot, and the prow comes out.
  const t = abs(side) - 1.5 - 0.05 * s - 0.45 * sin(s * 0.37 + 0.8) + 0.2 * sin(s * 1.9 + east * 2.1) + 1.1 * prow
  const meadow = 0.5 + 0.05 * sin(p.x * 2.3 + s) * sin(s * 1.7)
  const hang = bump(s, 6.5, 1.1) * east + bump(s, 13.5, 1) * (1 - east)
  const rim = 3.2 + 0.9 * rough + 1.3 * prow - 1.3 * hang + 0.04 * s
  const rise = smoothstep(0.1, 2, t)
  const groove = 1 - 0.12 * (0.5 + 0.5 * sin(s * 3.1 + east * 3)) * (1 - rise * rise)
  const wall = meadow + 0.5 * smoothstep(-1.4, 0.4, t) + (rim - 1) * (rise - 0.025 * sin(rise * 14)) * groove * (1 - canyon)
    + (1.8 + 1.4 * rough) * smoothstep(1.7, 7, t) * (1 - 0.6 * hang)
  const r = length(vec2((fract(s * 0.55 + 0.3) - 0.5) / 0.45, (t + 0.3) / 0.9))
  const spires = 0.6 * rim * pow(max(1 - r, 0), 1.3) * east * bump(s, 11.5, 2)
  const d = vec2((vec2(side, p.y) - vec2(0, -23.5)) / vec2(3.3, 2.8))
  const dome = 5.4 * smoothstep(1, 0, dot(d, d)) * smoothstep(0.95, -0.2, d.y)

  return mix(0.5, max(max(wall, spires), dome), smoothstep(3, 8, s)) - 4 * smoothstep(27, 32, s)
}

/** Ranges of ridged peaks where a broad mask rises, on rolling eroded foothills. `detail` 1 adds fine octaves. */
const dry = (p: vec2, detail: number) => {
  // One more massif on the right, so the range runs the width of the view.
  const c = vec2((p - vec2(11, 24)) / vec2(7, 5))
  const mask = max(smoothstep(-0.75, 0.2, eroded(vec2(p * 0.075 + vec2(1.3, 2.9)), 4)), 0.9 * exp(-dot(c, c)))
  // The leftmost summit is held down, so the range does not lean on its left end.
  const left = (p.x / max(p.y, 1) + 0.42) / 0.14
  const peak = ridged(vec2(p * 0.13 + vec2(5.2, 1.7)), detail) * mask * (1 - 0.12 * clamp(1 - left * left, 0, 1))
  const hills = eroded(vec2(p * 0.16 + vec2(3.1, 7.7)), 4)
  // The fourth power pulls only the highest crests up, into sharp summits.
  const height = 0.35 + 0.36 * hills + 3 * peak + 2.6 * peak * peak * peak * peak

  // How far out a point lies, the same in every direction, so the range rings home; ahead it is z, as it always was.
  const out = max(abs(p.y), abs(p.x) - 2)
  const ring = height * shape(out) - 4 * smoothstep(25, 32, out)

  return mix(ring, gorge(p, hills), smoothstep(-2, -8, p.y) * (1 - smoothstep(12, 20, abs(p.x))))
}


/** The level of the lake, and the line the river ahead winds along from west to east. */
export const WATER = 0.27
export const riverZ = (x: number) => 10.2 + 0.9 * sin(0.3 * x - 2.02) + 0.35 * sin(0.75 * x)
/** The valleys the rivers carved: 1 along their lines, 0 on the banks. The river ahead widens into a lake left of the middle.
 * The big river behind home runs down the gorge's floor along `midline`, narrowing to nothing at both ends. Its banks drop
 * about 1 to 1, well under the slope that shimmers. */
const valley = (p: vec2) => {
  const x = (p.x + 2.5) / 2.2
  const s = -p.y
  const behind = smoothstep(0.75, 0.3, abs(p.x - midline(s))) * smoothstep(5.5, 7.5, s) * (1 - smoothstep(18.5, 21, s))

  return max(smoothstep(1.6, 0.5, abs(p.y - riverZ(p.x)) / (1 + 1.3 * exp(-x * x))), behind)
}
/** The land with the valleys carved in it, under the water too. */
export const bed = (p: vec2, detail: number) => mix(dry(p, detail), WATER - 0.06, valley(p))
/** The water's level along the valleys, and far under the land elsewhere. */
export const flood = (p: vec2) => WATER - 1 + smoothstep(0, 0.2, valley(p))
/** The land as it is seen: the bed, flooded to the water's level along the valleys. */
export const ground = (p: vec2, detail: number) => max(bed(p, detail), flood(p))
