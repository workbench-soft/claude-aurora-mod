// The buildings, about 1 wide with the ground at y 0: the village houses by the lake, seen from a corner with
// their gable end and long side, the climbers' hut and the stave church. `kind` 0 to 5 is a house by the lake,
// 6 the hut, 7 and 8 the stave church, 10 and up an ochre, red or white house. The houses are painted like the fishing cabins of Lofoten, red more often than not.
// `snow` whitens the roofs, `t` drives the chimney smoke, `sun` is the side the sun stands on, -1 left to 1 right.
// Each answers its color times its cover, and its cover. Lines and rows fade out where a pixel is larger than they are.
import { abs, clamp, floor, fract, max, min, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { box, DARK, ellipse, ink, LAMP, LIME, limb, LOFOTEN, OCHRE, oneOf, over, patch, roof, SLATE, STONE, thin, TURF, WHITE, WOOD } from './figure'

/** Smoke rising from a chimney top at `c`, drifting with the wind. */
const smoke = (drawn: vec4, p: vec2, c: vec2, e: number, t: number, thick: number) => {
  let out = vec4(drawn)
  for (let k = 0; k < 4; k += 1) {
    const age = fract(t * 0.12 + k * 0.25)
    const at = vec2(c + vec2(age * 0.35 + 0.05 * sin(age * 6 + k), age * 0.22))
    out = vec4(over(out, smoothstep(1, -1, ellipse(p, at, vec2(0.04 + 0.07 * age)) / (0.03 + 0.05 * age)) * 0.4 * (1 - age) * smoothstep(0, 0.1, age) * thick, STONE, 0.95))
  }

  return out
}

const house = (p: vec2, e: number, kind: number, snow: number, t: number, sun: number) => {
  const third = kind - 3 * floor(kind / 3)
  const wall = vec3(kind > 9.5 ? oneOf(third, LIME, LOFOTEN, OCHRE) : oneOf(third, LOFOTEN, OCHRE, LOFOTEN))
  const tiles = vec3(snow > 0.5 ? WHITE * 1.4 : third > 1.5 ? TURF : SLATE)
  const h = 0.42 + 0.08 * fract(kind * 0.37)
  // The wall that faces the sun is light, the other in shade. Boards show on both once a pixel is small enough.
  const fine = smoothstep(0.03, 0.012, e)
  const boards = 0.2 * fine * fract(p.y * 22)
  const gable = 0.5 - 0.5 * sun
  const long = 0.45 + 0.5 * sun
  // The long side, darker close under its eave.
  let drawn = vec4(ink(vec4(0), box(p, vec2(0.22, h * 0.5), vec2(0.28, h * 0.5)), e, wall, long + boards - 0.5 * smoothstep(h - 0.11, h - 0.02, p.y)))
  // The gable end up to its peak, the posts the house stands on with the dark between them, and its framed door.
  drawn = vec4(ink(drawn, min(box(p, vec2(-0.28, h * 0.5), vec2(0.22, h * 0.5)), roof(p, -0.5, -0.06, h - 0.01, h + 0.25)), e, wall, gable + boards))
  drawn = vec4(ink(drawn, box(p, vec2(0, 0.02), vec2(0.5, 0.05)), e, STONE, fract(p.x * 9) > 0.35 ? -0.5 : 0.3))
  drawn = vec4(ink(drawn, box(p, vec2(-0.37, 0.15), vec2(0.07, 0.13)), e, LIME, 0.7))
  drawn = vec4(ink(drawn, box(p, vec2(-0.37, 0.15), vec2(0.045, 0.105)), e, WOOD, 0.3))
  // The window nearest the pixel: a small one under the gable's peak, one beside the door, two on the long side.
  const attic = p.y > h - 0.03 ? 1 : 0
  const c = vec2(attic > 0.5 ? vec2(-0.28, h + 0.06) : vec2(p.x < -0.055 ? -0.18 : p.x < 0.22 ? 0.09 : 0.35, h * 0.52))
  const half = vec2(vec2(0.045, 0.065) * (1 - 0.45 * attic))
  const glass = box(p, c, half)
  drawn = vec4(ink(drawn, glass - 0.024, e, LIME, 0.7))
  drawn = vec4(ink(drawn, glass, e, LAMP, 0.4))
  drawn = vec4(over(drawn, thin(max(min(abs(p.x - c.x), abs(p.y - c.y)), glass), 0.007, e), LIME, 0.6))
  // White boards on the corners.
  drawn = vec4(over(drawn, thin(max(min(abs(p.x + 0.055), abs(abs(p.x) - 0.49)), max(p.y - h, -p.y)), 0.018, e), LIME, 0.3 + 0.4 * gable))
  // The roof, running back from the gable, lighter toward its ridge, its rows of tiles, and the white boards along the gable's edge.
  drawn = vec4(ink(drawn, patch(p, vec2(-0.03, h - 0.04), vec2(0.56, h - 0.04), vec2(0.36, h + 0.3), vec2(-0.28, h + 0.3)), e, tiles, long + 0.25 * smoothstep(h, h + 0.3, p.y) + 0.2 * fine * fract(p.y * 22)))
  drawn = vec4(ink(drawn, max(roof(p, -0.55, -0.01, h - 0.05, h + 0.31), -roof(p, -0.5, -0.06, h - 0.06, h + 0.25)), e, LIME, 0.6))
  drawn = vec4(ink(drawn, box(p, vec2(0.24, h + 0.31), vec2(0.04, 0.08)), e, STONE, 0.3 + 0.4 * sun))

  return vec4(smoke(drawn, p, vec2(0.24, h + 0.4), e, t + kind * 3, 0.5 + 0.5 * snow))
}

/** A stave church of tarred timber, seen from its long side, after the churches of the Sogn valleys. From the ground up:
 * a stone footing, the low gallery round the nave with its arcade of small openings and its lean-to roof, the nave wall with
 * round lit windows, the nave's roof, the raised roof over the middle, and a ridge turret with a
 * spire. A porch with a carved portal stands in front, the round apse at the east end has a roof of its
 * own, and dragon heads curl up from the ends of both ridges. Every roof is dark shingle over honey-brown walls, and the
 * walls lie in shadow close under the eaves, so the tiers stand apart from far off. */
const stave = (p: vec2, f: number, snow: number, sun: number) => {
  // Drawn on a grid of 50 to the unit, in whole numbers and in loops: a shader holds only so many different numbers and so much code.
  const q = vec2(p * 50)
  const e = f * 50
  const fine = smoothstep(0.8, 0.3, e)
  // The sun lights the side of each tier that it stands on.
  const side = 0.35 + 0.012 * sun * q.x
  // Shingles in rows 1.33 high, darker at the bottom of a row, and upright planks, the staves.
  const tone = side + 0.3 * fine * fract(q.y * 0.75)
  const shingle = vec3(snow > 0.5 ? WHITE * 1.4 : WOOD * 0.3)
  const timber = vec3(WOOD * 1.9)
  const plank = side + 0.3 * fine * fract(q.x * 0.75)
  let drawn = vec4(ink(vec4(0), box(q, vec2(0), vec2(31, 2)), e, STONE, 0.35))
  // The apse at the east end.
  drawn = vec4(ink(drawn, box(q, vec2(27, 8), vec2(5, 8)), e, timber, plank - 0.6 * smoothstep(10, 15, q.y)))
  // Three tiers, each smaller than the one below: the gallery with its arcade, the nave with its lit round windows, and
  // the raised roof over the middle. Each is a wall of staves, a row of openings and a shingled roof up to the next wall.
  for (let k = 0; k < 3; k += 1) {
    const half = 25 - 6.5 * k
    const mid = 6 + 19.5 * k
    const foot = mid + 5.5 - 1.5 * k
    const nave = k > 0.5 && k < 1.5 ? 1 : 0
    const low = k < 0.5 ? 1 : 0
    const top = foot + 10 + 5 * nave
    drawn = vec4(ink(drawn, box(q, vec2(-1, mid), vec2(half, 5 - 1.5 * k)), e, timber, plank - 0.6 * smoothstep(foot - 5, foot, q.y)))
    // The opening nearest the pixel: ten in the gallery, five lit ones in the nave, three above.
    const gap = 7 - 2 * low
    const n = clamp(floor((q.x + 1) / gap + 0.5), k - 3 - low, 3 - k + 2 * low)
    drawn = vec4(ink(drawn, ellipse(q, vec2(gap * n - 1 - 2.5 * low, mid), vec2(1.2, 2.4 - 0.5 * k)), e, nave > 0.5 ? LAMP : DARK, 0.4))
    drawn = vec4(ink(drawn, patch(q, vec2(-3.5 - half, foot), vec2(1.5 + half, foot), vec2(half - 4.5, top), vec2(2.5 - half, top)), e, shingle, tone))
    // A light board along the eave.
    drawn = vec4(ink(drawn, box(q, vec2(-1, foot), vec2(half + 2.5, 0.5)), e, timber, 0.9))
    // Dragon heads: a neck up from each end of the two upper ridges, curling outward.
    const way = q.x < -1 ? -1 : 1
    const end = vec2(way * (half - 3.5) - 1, top)
    const neck = vec2(end + vec2(way * 3, 4))
    drawn = vec4(ink(drawn, low > 0.5 ? 9 : min(limb(q, end, neck, 0.9, 0.6), limb(q, neck, vec2(neck + vec2(way * 4, 1)), 0.8, 0.3)), e, timber, 0.4))
  }
  // The ridge turret, the apse's roof, then the turret's small roof and the spire with its cross.
  drawn = vec4(ink(drawn, box(q, vec2(-1, 60), vec2(3, 2)), e, timber, 0.6))
  for (let k = 0; k < 3; k += 1) {
    const x = k < 0.5 ? 27 : -1
    const w = 6 - 2 * k
    const y = k < 0.5 ? 16 : 58 + 4 * k
    drawn = vec4(ink(drawn, roof(q, x - w, x + w, y, y + (k < 0.5 ? 15 : 1 + 5 * k)), e, shingle, tone))
  }
  drawn = vec4(ink(drawn, min(box(q, vec2(-1, 78), vec2(0.4, 3)), box(q, vec2(-1, 78), vec2(1.5, 0.4))), e, timber, 0.9))
  // The porch in front: the light carved portal round the dark door, under its own gabled roof with light boards along its edges.
  drawn = vec4(ink(drawn, box(q, vec2(-1, 7), vec2(5, 7)), e, timber, 0.9))
  drawn = vec4(ink(drawn, min(box(q, vec2(-1, 4), vec2(2.4, 4)), ellipse(q, vec2(-1, 8), vec2(2.4))), e, DARK, 0.2))
  drawn = vec4(ink(drawn, roof(q, -9, 7, 13, 24), e, timber, 1))

  return vec4(ink(drawn, roof(q, -7, 5, 13, 21.5), e, shingle, tone))
}

export const building = (p: vec2, e: number, kind: number, snow: number, t: number, sun: number) =>
  vec4(kind > 6.5 && kind < 8.5 ? stave(p, e, snow, sun) : house(p, e, kind, snow, t, sun))
