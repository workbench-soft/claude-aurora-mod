// The land, and the one place to change it. Every other engine reads `ground` (height at a point),
// so a new terrain is a new `dry` here: the march, the light, the forest and the snow follow it.
// A river valley is carved across it and flooded to a level lake. Mountains stand all round home, and behind it,
// to the south, a deep valley runs between sheer granite walls to a dome at its head, after Yosemite.
import { abs, clamp, dot, exp, max, mix, sin, smoothstep, sqrt, step, vec2 } from 'claude-code/shader'
import { eroded, ridged } from './noise'

/** Low near the camera, full height in the middle distance, gone past it: the far ranges are `ranges`. */
const shape = (z: number) => mix(0.1, 1, smoothstep(1, 16, z)) * (1 - smoothstep(25, 31, z))

/** The valley behind home: a flat floor winding south between sheer granite walls, and a dome at its head, its
 * face cut sheer toward home. Past it the land drops away, as it does past the range ahead. Kept small: the shader's code has a size cap. */
const gorge = (p: vec2) => {
  const s = -p.y
  const wall = smoothstep(2 + 0.06 * s, 2.7 + 0.06 * s, abs(p.x - 0.9 * sin(s * 0.23 + 1.3))) * smoothstep(-4, -9, p.y)
  const d = vec2((p - vec2(0.9, -23)) / vec2(2.4, 2))

  return max(mix(0.55, 3.4 + 0.5 * sin(p.x * 0.9) * sin(p.y * 0.7), wall), 4.8 * sqrt(max(1 - dot(d, d), 0)) * step(d.y, 0.5)) - 4 * smoothstep(27, 32, s)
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

  return mix(ring, gorge(p), smoothstep(-2, -8, p.y) * (1 - smoothstep(12, 20, abs(p.x))))
}


/** The level of the lake, and the line the river winds along from west to east. */
export const WATER = 0.27
export const riverZ = (x: number) => 10.2 + 0.9 * sin(0.3 * x - 2.02) + 0.35 * sin(0.75 * x)
/** The valley the river carved: 1 along its line, 0 on the banks. It widens into a lake left of the middle. */
const valley = (p: vec2) => {
  const x = (p.x + 2.5) / 2.2

  return smoothstep(1.6, 0.5, abs(p.y - riverZ(p.x)) / (1 + 1.3 * exp(-x * x)))
}
/** The land with the valley carved in it, under the water too. */
export const bed = (p: vec2, detail: number) => mix(dry(p, detail), WATER - 0.06, valley(p))
/** The land as it is seen: the bed, flooded to the water's level along the valley. */
export const ground = (p: vec2, detail: number) => max(bed(p, detail), WATER - 1 + smoothstep(0, 0.2, valley(p)))
