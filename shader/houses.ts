// The buildings of the flight, about 1 wide with the ground at y 0: the village houses by the lake, seen from a corner with
// their gable end and long side, the climbers' hut and the stave church. `kind` 0 to 5 is a house by the lake,
// 6 the hut, 7 and 8 the stave church, 10 and up a red, yellow or blue house of the painted village with a turf roof.
// `snow` whitens the roofs; `t` drives the chimney smoke. Each answers x its shade, y its cover.
import { abs, clamp, floor, fract, max, min, sin, smoothstep, vec2 } from 'claude-code/shader'
import { box, BRIGHT, CREAM, DARK, ellipse, fill, ink, LAMP, limb, over, patch, RED, roof, SKYBLUE, STONE, thin, WHITE, WOOD, YELLOW } from './figure'

/** A window in a white frame with a bar across and one down: lit by night for `lit` 1, else a dark pane. */
const pane = (drawn: vec2, p: vec2, c: vec2, half: vec2, e: number, lit: number) => {
  const d = box(p, c, half)
  const bar = min(abs(p.x - c.x), abs(p.y - c.y))

  return vec2(ink(drawn, d - 0.012, e, d > 0 || bar < 0.006 ? WHITE : lit > 0.5 ? LAMP : DARK, d > 0 || bar < 0.006 ? 0.75 : 0.2))
}

/** Smoke rising from a chimney top at `c`, drifting with the wind. */
const smoke = (drawn: vec2, p: vec2, c: vec2, e: number, t: number, thick: number) => {
  let out = vec2(drawn)
  for (let k = 0; k < 4; k += 1) {
    const age = fract(t * 0.12 + k * 0.25)
    const at = vec2(c + vec2(age * 0.35 + 0.05 * sin(age * 6 + k), age * 0.75))
    out = vec2(over(out, fill(ellipse(p, at, vec2(0.04 + 0.11 * age)), e) * 0.5 * (1 - age) * smoothstep(0, 0.1, age) * thick, STONE, 0.95))
  }

  return out
}

const house = (p: vec2, e: number, kind: number, snow: number, t: number) => {
  const hut = kind > 5.5 && kind < 6.5 ? 1 : 0
  const painted = kind > 9.5 ? 1 : 0
  const wall = painted > 0.5 ? (kind - 3 * floor(kind / 3) < 0.5 ? YELLOW : kind - 3 * floor(kind / 3) < 1.5 ? BRIGHT : SKYBLUE) : hut > 0.5 ? WOOD : kind - 3 * floor(kind / 3) < 0.5 ? WOOD : kind - 3 * floor(kind / 3) < 1.5 ? WHITE : CREAM
  const tiles = snow > 0.5 ? WHITE : hut + painted > 0.5 || kind - 2 * floor(kind / 2) > 0.5 ? DARK : RED
  const h = 0.42 + 0.08 * fract(kind * 0.37)
  let drawn = vec2(0)
  drawn = vec2(ink(drawn, box(p, vec2(0.02, -0.01), vec2(0.5, 0.035 + 0.03 * hut)), e, STONE, 0.2))
  // The long side, in shade, under its roof running back from the gable. The walls show their courses of logs.
  const logs = 0.1 * smoothstep(0.3, 0.6, fract(p.y * 22))
  drawn = vec2(ink(drawn, box(p, vec2(0.22, h * 0.5), vec2(0.28, h * 0.5)), e, wall, 0.26 + logs))
  const lights = fract(kind * 0.71)
  drawn = vec2(pane(drawn, p, vec2(0.08, h * 0.6), vec2(0.04, 0.05), e, lights > 0.25 ? 1 : 0))
  drawn = vec2(pane(drawn, p, vec2(0.4, h * 0.6), vec2(0.04, 0.05), e, lights > 0.6 ? 1 : 0))
  // A box of red flowers under each window of the long side.
  drawn = vec2(ink(drawn, box(vec2(abs(p.x - 0.24), p.y), vec2(0.16, h * 0.6 - 0.075), vec2(0.05, 0.013)), e, RED, 0.7))
  const side = patch(p, vec2(-0.02, h - 0.03), vec2(0.56, h - 0.03), vec2(0.36, h + 0.3), vec2(-0.28, h + 0.3))
  drawn = vec2(ink(drawn, side, e, tiles, 0.32 + 0.12 * smoothstep(0.4, 0.6, fract(p.y * 28))))
  // The chimney and its smoke, thicker in the cold.
  drawn = vec2(ink(drawn, box(p, vec2(0.26, h + 0.24), vec2(0.035, 0.09)), e, STONE, 0.45))
  drawn = vec2(smoke(drawn, p, vec2(0.26, h + 0.34), e, t + kind * 3, 0.5 + 0.5 * snow))
  // The gable end, in the light, with its door and two windows, and the roof's edge over it.
  drawn = vec2(ink(drawn, box(p, vec2(-0.28, h * 0.5), vec2(0.22, h * 0.5)), e, wall, 0.55 + logs))
  // Under the roof the gable is boarded with dark timber.
  drawn = vec2(ink(drawn, roof(p, -0.48, -0.08, h - 0.01, h + 0.235), e, WOOD, 0.45 + 0.2 * smoothstep(0.4, 0.6, fract(p.x * 40))))
  // The door in a white frame.
  const door = box(p, vec2(-0.28, 0.1), vec2(0.05, 0.1))
  drawn = vec2(ink(drawn, door - 0.012, e, door > 0 ? WHITE : WOOD, door > 0 ? 0.75 : 0.12))
  drawn = vec2(pane(drawn, p, vec2(-0.41, h * 0.62), vec2(0.035, 0.045), e, lights > 0.4 ? 1 : 0))
  drawn = vec2(pane(drawn, p, vec2(-0.15, h * 0.62), vec2(0.035, 0.045), e, hut + (lights > 0.15 ? 1 : 0)))
  const eaves = max(roof(p, -0.56, 0, h - 0.035, h + 0.3), -roof(p, -0.47, -0.09, h, h + 0.235))

  return vec2(ink(drawn, eaves, e, tiles, 0.5))
}

/** A stave church of tarred timber, seen from its long side, after the churches of the Sogn valleys. From the ground up:
 * a stone footing, the low gallery round the nave with its arcade of small openings and its lean-to roof, the nave wall with
 * round lit windows between corner staves, the nave's roof, the raised roof over the middle, and a ridge turret with a
 * spire. A porch with a carved portal stands in front, the round apse at the east end has a roof of its
 * own, and dragon heads curl up from the ends of both ridges. Every roof is shingled in scalloped rows. */
const stave = (p: vec2, f: number, snow: number) => {
  // Drawn on a grid of 50 to the unit, in whole numbers and in loops: a shader holds only so many different numbers and so much code.
  const q = vec2(p * 50)
  const e = f * 50
  // Shingles: rows 1.33 high, each row's scallops set half a shingle off the row below, darker at the bottom of a row.
  const scallop = 0.1 + 0.15 * smoothstep(0.15, 0.7, fract(q.y * 0.75)) + 0.1 * smoothstep(0.35, 0.65, fract(q.x * 0.75 + floor(q.y * 0.75) * 0.5))
  const shingle = snow > 0.5 ? WHITE : WOOD
  const tone = snow > 0.5 ? 0.5 + scallop : scallop
  // Upright planks, the staves.
  const plank = 0.15 * smoothstep(0.35, 0.65, fract(q.x * 0.75))
  let drawn = vec2(ink(vec2(0), box(q, vec2(0), vec2(31, 2)), e, STONE, 0.35))
  // The apse at the east end.
  drawn = vec2(ink(drawn, box(q, vec2(27, 8), vec2(5, 8)), e, WOOD, 0.35 + plank))
  // Three tiers, each smaller than the one below: the gallery with its arcade, the nave with its lit round windows, and
  // the raised roof over the middle. Each is a wall of staves, a row of openings and a shingled roof up to the next wall.
  for (let k = 0; k < 3; k += 1) {
    const half = 25 - 6.5 * k
    const mid = 6 + 19.5 * k
    const foot = mid + 5.5 - 1.5 * k
    const nave = k > 0.5 && k < 1.5 ? 1 : 0
    const low = k < 0.5 ? 1 : 0
    const top = foot + 10 + 5 * nave
    drawn = vec2(ink(drawn, box(q, vec2(-1, mid), vec2(half, 5 - 1.5 * k)), e, WOOD, 0.3 + 0.075 * k + plank))
    // The opening nearest the pixel: ten in the gallery, five lit ones in the nave, three above.
    const gap = 7 - 2 * low
    const n = clamp(floor((q.x + 1) / gap + 0.5), k - 3 - low, 3 - k + 2 * low)
    drawn = vec2(ink(drawn, ellipse(q, vec2(gap * n - 1 - 2.5 * low, mid), vec2(1, 2 - 0.5 * k)), e, LAMP * nave, 0.15 + 0.45 * nave))
    drawn = vec2(ink(drawn, patch(q, vec2(-3.5 - half, foot), vec2(1.5 + half, foot), vec2(half - 4.5, top), vec2(2.5 - half, top)), e, shingle, tone))
    // Dragon heads: a neck up from each end of the two upper ridges, curling outward.
    for (let j = 0; j < 2; j += 1) {
      const side = 2 * j - 1
      const end = vec2(side * (half - 3.5) - 1, top)
      const neck = vec2(end + vec2(side * 3, 4))
      drawn = vec2(ink(drawn, low > 0.5 ? 1 : min(limb(q, end, neck, 0.6, 0.4), limb(q, neck, vec2(neck + vec2(side * 4, 1)), 0.6, 0.2)), e, WOOD, 0.3))
    }
  }
  // The apse's roof, then the ridge turret with its small roof and the spire with its cross.
  drawn = vec2(ink(drawn, box(q, vec2(-1, 60), vec2(3, 2)), e, WOOD, 0.5 + plank))
  for (let k = 0; k < 3; k += 1) {
    const x = k < 0.5 ? 27 : -1
    const w = 6 - 2 * k
    const y = k < 0.5 ? 16 : 58 + 4 * k
    drawn = vec2(ink(drawn, roof(q, x - w, x + w, y, y + (k < 0.5 ? 15 : 1 + 5 * k)), e, shingle, tone))
  }
  drawn = vec2(over(drawn, thin(min(limb(q, vec2(-1, 76), vec2(-1, 80), 0, 0), limb(q, vec2(-2, 78), vec2(0, 78), 0, 0)), 0.3, e), STONE, 0.9))
  // The porch in front: the light carved portal round the dark door, under its own gabled roof.
  drawn = vec2(ink(drawn, box(q, vec2(-1, 7), vec2(4, 7)), e, WOOD, 0.6 + plank))
  drawn = vec2(ink(drawn, box(q, vec2(-1, 5), vec2(3, 6)), e, WOOD, 0.85))
  drawn = vec2(ink(drawn, min(box(q, vec2(-1, 4), vec2(2, 4)), ellipse(q, vec2(-1, 8), vec2(2))), e, DARK, 0.2))
  drawn = vec2(ink(drawn, roof(q, -8, 6, 14, 23), e, shingle, tone))

  // Light bargeboards along the porch roof's edges.
  return vec2(ink(drawn, max(roof(q, -8, 6, 14, 23), -roof(q, -7, 5, 13, 21)), e, WOOD, 0.85))
}

export const building = (p: vec2, e: number, kind: number, snow: number, t: number) =>
  vec2(kind > 6.5 && kind < 8.5 ? stave(p, e, snow) : house(p, e, kind, snow, t))
