// The land, and the one place to change it. Every other engine reads `ground` (height at a point),
// so a new terrain is a new `dry` here: the march, the light, the forest and the snow follow it. The 2D view (`shader-fixed/`)
// reads this same file, so both views stand on one land.
// A river valley is carved across it and flooded to a level lake. Mountains stand all round home, and behind it,
// to the south, a gentle valley runs between forested slopes, with a river and a village on its floor.
import { abs, clamp, dot, exp, length, max, min, mix, sin, smoothstep, vec2, vec4 } from 'claude-code/shader'
import { rangeNoise } from './noise'

/** Low near the camera, full height in the middle distance, gone past it: the far ranges are `ranges`. */
const shape = (z: number) => mix(0.1, 1, smoothstep(1, 16, z)) * (1 - smoothstep(25, 31, z))

/** The middle of the valley behind home, as x, `s` units behind it: the gorge's walls, the river, the village and its boats follow it. */
export const midline = (s: number) => 0.9 * sin(s * 0.23 + 1.3) + 0.35 * sin(s * 0.61)

/** The valley behind home: a meadow floor winds south along `midline`, between forested slopes that rise smoothly to the
 * mountains round home, and a slope closes its head. `rough` is the hills' noise, so the rims are ragged. No slope is
 * steeper than about 1 to 1: a steep face shimmers as the camera turns, and the trees can stand on all of it. */
const gorge = (p: vec2, rough: number) => {
  const s = -p.y
  const t = abs(p.x - midline(s)) - 1.8 + 0.3 * sin(s * 0.37 + 0.8)
  const meadow = 0.5 + 0.05 * sin(p.x * 2.3 + s) * sin(s * 1.7)
  const slope = (1.3 + 1.2 * rough) * smoothstep(0, 6, t) + 2.2 * smoothstep(18, 26, s)

  return mix(0.5, meadow + slope, smoothstep(3, 8, s)) - 4 * smoothstep(27, 32, s)
}

/** Ranges of ridged peaks where a broad mask rises, on rolling eroded foothills. `detail` 1 adds fine octaves. */
const dry = (p: vec2, detail: number) => {
  // One more massif on the right, so the range runs the width of the view.
  const c = vec2((p - vec2(11, 24)) / vec2(7, 5))
  const layers = rangeNoise(vec2(p * 0.075 + vec2(1.3, 2.9)), vec2(p * 0.16 + vec2(3.1, 7.7)), vec2(p * 0.13 + vec2(5.2, 1.7)), detail)
  const mask = max(smoothstep(-0.75, 0.2, layers.x), 0.9 * exp(-dot(c, c)))
  // The leftmost summit is held down, so the range does not lean on its left end.
  const left = (p.x / max(p.y, 1) + 0.42) / 0.14
  const peak = layers.z * mask * (1 - 0.12 * clamp(1 - left * left, 0, 1))
  const hills = layers.y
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
/** How wide the river's valley is at `x`: 1 along the river, over 2 at the lake. The coast road and the shore keep to it. */
export const widthAt = (x: number) => 1 + 1.3 * exp(-((x + 2.5) / 2.2) * ((x + 2.5) / 2.2))
/** The valleys the rivers carved: 1 along their lines, 0 on the banks. The river ahead widens into a lake left of the middle.
 * The big river behind home runs down the gorge's floor along `midline`, narrowing to nothing at both ends. Its banks drop
 * about 1 to 1, well under the slope that shimmers. */
const valley = (p: vec2) => {
  const s = -p.y
  const behind = smoothstep(0.75, 0.3, abs(p.x - midline(s))) * smoothstep(5.5, 7.5, s) * (1 - smoothstep(18.5, 21, s))

  return max(smoothstep(1.6, 0.5, abs(p.y - riverZ(p.x)) / widthAt(p.x)), behind)
}
/** The village's headland, a low shelf that runs from the foot of the slope out into the lake: its middle and its half sizes. */
export const HEADLAND = vec4(-1.75, 10.92, 1.32, 0.74)
/** How far out on the headland a spot is: 0 in its middle, about 1 at the water, with a ragged edge of small coves. */
export const outOnHeadland = (p: vec2) =>
  length(vec2((p - HEADLAND.xy) / HEADLAND.zw)) + 0.05 * sin(p.x * 7 + p.y * 5)
/** The visible height and water depth share one sample of the valley. */
const terrainAt = (p: vec2, detail: number) => {
  const cut = valley(p)
  const land = mix(mix(dry(p, detail), WATER - 0.06, cut), 0.31 + 0.27 * smoothstep(10.35, 11.75, p.y), smoothstep(1.2, 0.8, outOnHeadland(p)))
  // A round barrow under the post. A curled spine, tapering tail and resting head below the eastern ridge.
  const mound = smoothstep(0.35, 0, length(vec2(p - vec2(-1.05, 12.2))))
  const q = vec2(p - vec2(5, 13))
  const spine = abs(length(vec2(q.x, q.y * 1.5)) - 0.65)
  const neck = smoothstep(-0.82, 0.2, q.x + 1.6 * q.y)
  const curl = smoothstep(0.32, 0, spine) * neck
  const jaw = q.x + 0.54
  const head = smoothstep(0.19, 0, length(vec2(jaw * 0.45, abs(q.y - 0.12) + min(jaw, 0) * 0.75)))

  const bed = land + 0.16 * mound + 0.25 * max(head, curl * (0.85 + 0.15 * sin(20 * q.x)))
  const top = max(bed, WATER - 1 + smoothstep(0, 0.2, cut))

  return vec2(top, top - bed)
}
export const ground = (p: vec2, detail: number) => terrainAt(p, detail).x
/** The fall east and north in xy, the height and water depth at the centre in zw. */
export const fallAt = (p: vec2, e: number) => {
  let sum = vec4(0)
  for (let k = 0; k < 5; k += 1) {
    const sign = k < 1.5 ? 1 : -1
    const lane = vec2(k > 3.5 ? 0 : k % 2 < 0.5 ? sign : 0, k > 3.5 || k % 2 < 0.5 ? 0 : sign)
    const q = vec2(p - lane * e)
    const at = terrainAt(q, k > 3.5 ? 0 : 1)
    sum = vec4(sum + vec4(lane * at.x, k > 3.5 ? at : vec2(0)))
  }

  return sum
}
