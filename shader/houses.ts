// The buildings as solids: the houses by the lake and the river, the climbers' hut and the stave churches. Each is a few boxes,
// some under a pitched roof, and a pixel shows the first one its line of sight meets. So a building turns with the camera,
// each face takes the sun by the way it looks, and the same solids throw the shadow. All sizes are in the building's own length.
// The pose's x picks one: 0 a red house, 1 a white one, 2 an ochre one, 3 a shed of bare boards, 4 the smithy, 5 the stables, 6 the town hall,
// 7 the stave church, 8 a length of the pier, 9 the paddock's fence and -1 a red cabin on posts. Its w is how much smoke the chimney gives.
import { abs, floor, fract, length, max, min, mix, normalize, sign, sin, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { box, DRIFTWOOD, FALU, fill, LAMP, LIME, OCHRE, oneOf, SLATE, STONE, TURF, WOOD } from './figure'
import { SOLID_ROW, SOLIDS } from './pines'
import { T } from './daylight'
import { noise1 } from './noise'
import { COLD } from './seasons'
import { MOST, SHAPE_FROM } from './solids'
import { CAST_SHADE } from './sunlight'

/** The first cell of the shape a kind of building has. */
const shapeCell = (kind: number) => SHAPE_FROM + 2 * max(floor(kind - 2.5), 0)
/** A shape: x its first solid, y how many it has, z its scale and w its height. */
export const shapeOf = (kind: number) => vec4(SOLIDS.at(vec2(shapeCell(kind), SOLID_ROW)))
/** Half a shape's length and half its width. */
export const spreadOf = (kind: number) => vec4(SOLIDS.at(vec2(shapeCell(kind) + 1, SOLID_ROW)))
/** Turns `v` about the upright into the building's own frame, `turn` the way its long side runs. */
const own = (v: vec3, turn: vec2) => vec3(v.x * turn.x + v.z * turn.y, v.y, v.z * turn.x - v.x * turn.y)

/** The building along the line `way` through `from`: its color before any light, its cover, how far along it stands and the way the wall there faces. `e` is a pixel's size.
 * With `flat` the line runs from a spot on the ground to the sun, and the cover is how much of the sun the building keeps from it. */
export const building = (from: vec3, way: vec3, e: number, pose: vec4, flat: number) => {
  const church = pose.x > 6.5 && pose.x < 7.5
  const quay = pose.x > 7.5 && pose.x < 8.5
  const smithy = pose.x > 3.5 && pose.x < 4.5
  const stables = pose.x > 4.5 && pose.x < 5.5
  const hall = pose.x > 5.5 && pose.x < 6.5
  const fence = pose.x > 8.5 && pose.x < 9.5
  const posts = quay || pose.x < -0.5
  const shape = vec4(shapeOf(pose.x))
  const walled = vec4(spreadOf(pose.x)).z
  const line = vec3(own(way, pose.yz) + vec3(0.0001))
  const start = vec3(own(from, pose.yz))
  // Where the line meets the building: `met.x` how far along, `met.y` how thick the building is there, and the part it meets first.
  let met = vec2(9, 0)
  let at = vec4(0)
  let up = vec4(0)
  const per = vec3(1 / line)
  const thin = vec3(abs(per))
  for (let k = 0; k < MOST; k += 1) {
    // The first solids count twice: once as the walls and once as the wider roof over them. A rail or a gable's head has no width of its own, so each gets a little.
    const part = min(k, shape.y - 1)
    const lid = part < 2 * walled ? part % 2 : -0.1
    const cell = 2 * (shape.x + (lid < 0 ? part - walled : floor(part / 2)))
    const a = vec4(vec4(SOLIDS.at(vec2(cell, SOLID_ROW))) + vec4(0, 0, 0.04, 0.04) * abs(lid))
    const raw = vec4(SOLIDS.at(vec2(cell + 1, SOLID_ROW)))
    const b = vec4(lid < 0 ? raw : lid > 0.5 ? vec4(raw.y - 0.02, raw.yzw) : vec4(raw.x, raw.y + 0.04 * max(raw.z, raw.w), 0, 0))
    const roofed = b.z + b.w > 0
    const foot = b.x
    const mid = ((roofed ? 2 : b.y) + foot) * 0.5
    const o = vec3(start - vec3(a.x, mid, a.y))
    const reach = vec3(vec3(a.z, mid - foot, a.w) * thin)
    const middle = vec3(o * per)
    // The roof's slopes: the line goes in through those it falls onto and out through the rest. Without a roof they stand far off.
    const s = vec4(b.w, -b.w, b.z, -b.z)
    const over = vec4(o.xxzz * s + start.y - b.y - vec4(vec2(b.w > 0 ? b.w * a.z : 9), vec2(b.z > 0 ? b.z * a.w : 9)))
    const fall = vec4(line.xxzz * s + line.y)
    const goes = vec4(step(0, fall))
    const t = vec4(over / fall)
    const into = vec4(vec4(-9) * goes + t * (goes - 1))
    const out = vec4(vec4(9) * (1 - goes) - t * goes)
    const lo = vec3(max(vec3(vec3(0) - middle - reach), vec3(max(into.x, into.y), max(into.z, into.w), 9 * flat - 9)))
    const hi = vec3(min(vec3(reach - middle), vec3(min(out.x, out.y), min(out.z, out.w), 9)))
    const near = max(max(lo.x, lo.y), lo.z)
    const thick = min(min(hi.x, hi.y), hi.z) - near
    const first = thick > 0 && near < met.x
    at = vec4(first ? a : at)
    up = vec4(first ? b : up)
    met = vec2(first ? near : met.x, max(met.y, thick))
  }
  // A shadow is sharp by the wall that throws it and soft far from it. Close round the foot the ground is dark even with no sun.
  const cov = fence && flat < 0.5 ? step(0.001, met.y) : smoothstep(0, 2 * e + flat * (0.02 + 0.16 * max(met.x, 0) * step(met.x, 8)), met.y)
  if (flat > 0.5 || cov < 0.004) {
    const foot = box(vec2(start.xz), vec2(0), vec2(church ? vec2(0.6, 0.3) : quay || fence ? vec2(0) : hall || stables ? vec2(0.44, 0.17) : vec2(0.42, 0.25)))
    // The forge's smoke leans with the wind, swells and thins as it climbs from the chimney.
    const high = start.y - shape.w + 0.04
    const trail = ((start.x + 0.34) * line.z - start.z * line.x) / length(line.xz) + high * (0.3 + 0.5 * noise1(high * 5 - T * 0.5))
    const smoke = pose.w * smoothstep(0, 0.03, high) * smoothstep(0.55, 0.05, high) * smoothstep(0.05 + 0.2 * high, 0, abs(trail)) * (1 - flat)

    return { own: vec3(0.4, 0.41, 0.43), cover: flat > 0.5 ? max(cov * CAST_SHADE * (fence ? 0.4 : 1), fence ? 0 : 0.5 * smoothstep(0.13, 0, foot)) : smoke * 0.6, far: 0, facing: vec3(0, 1, 0) }
  }
  const p = vec3(start + line * met.x)
  const q = vec2(p.xz - at.xy)
  // How far outside each pair of faces the spot is: the largest is the face it lies on.
  const wall = vec2(abs(q) - at.zw)
  const slope = vec2(up.y + up.wz * (at.zw - abs(q)) - p.y)
  const roofed = up.z + up.w > 0 ? 1 : 0
  const high = roofed * min(up.w > 0 ? slope.x : 9, up.z > 0 ? slope.y : 9) + 9 * (1 - roofed)
  const deck = quay && p.y > 0.099
  const tiled = high < 0.004 || deck ? 1 : 0
  const alongX = tiled > 0.5 ? (up.w > 0 && (up.z < 0.01 || slope.x < slope.y) ? 1 : 0) : wall.x > wall.y ? 1 : 0
  const steep = max(up.z, up.w)
  const facing = vec3(normalize(vec3(alongX * sign(q.x), 0, (1 - alongX) * sign(q.y)) * (tiled > 0.5 ? steep : 1) + vec3(0, tiled, 0)))
  const u = alongX > 0.5 ? q.y : q.x
  const width = alongX > 0.5 ? at.w : at.z
  const fine = smoothstep(0.02, 0.006, e)
  // The front is the side the annex, the porch or the steps stand on.
  const front = alongX < 0.5 && q.y < 0
  const bare = pose.x > 2.5 && pose.x < 3.5 || quay || fence
  const timber = church || stables
  const paint = vec3(mix(mix(hall ? vec3(0.56, 0.44, 0.2) : oneOf(pose.x, FALU, LIME, OCHRE), DRIFTWOOD, bare ? 1 : 0), WOOD * 0.95, timber ? 1 : 0))
  const trim = vec3(mix(mix(LIME, DRIFTWOOD * 1.2, bare || smithy ? 1 : 0), WOOD * 1.7, timber ? 1 : 0))
  const worn = fract(sin(floor((tiled > 0.5 ? p.y : u) * 30) * 7.1 + pose.x) * 43758.5453) * 0.25 + 0.8
  // The walls: upright boards, a stone footing, corner boards, and rows of small windows. The smithy is of rough stones, each its own grey.
  const course = floor(p.y * 25)
  const stones = vec2(u * 14 + course * 0.4, p.y * 25)
  const rock = vec3(STONE * (0.6 + 0.8 * fract(sin(floor(stones.x) * 7.1 + course * 3) * 43758.5453)) * (1 - 0.5 * fine * smoothstep(0.35, 0.48, max(abs(fract(stones.x) - 0.5), abs(fract(stones.y) - 0.5)))))
  let col = vec3(smithy ? rock : paint * (worn - 0.2 * fine * smoothstep(0.7, 0.9, fract((stables ? p.y : u) * 30))))
  col = vec3(mix(col, trim, fill(min(min(width - abs(u) - 0.009, high - 0.018), hall ? abs(p.y - 0.29) - 0.007 : 9), e) * (smithy ? 0 : 1)))
  const gap = church ? 0.1 : hall ? 0.15 : 0.2
  const cell = floor(u / gap)
  const row = roofed > 0.5 ? up.y + (up.x > 0 ? 0.12 : -0.04) : church ? up.y - 0.06 : hall ? (p.y > 0.29 ? 0.41 : 0.17) : smithy ? 0.12 : 0.17
  const at0 = vec2(roofed > 0.5 ? u : u - (cell + 0.5) * gap, p.y - row)
  const pane = box(at0, vec2(0), church ? vec2(0.012, 0.03) : hall ? vec2(0.025, 0.042) : vec2(0.022, 0.032))
  // The hall's door takes the place of the lower window in its front gable.
  const plain = quay || stables || fence || (smithy && (front || roofed > 0.5)) || (hall && front && q.y > -0.15 && at.w < 0.15 && p.y < 0.29)
  const inside = (roofed > 0.5 || (abs((cell + 0.5) * gap) < width - 0.05 && up.x < 0.7)) && !plain ? 0 : 1
  col = vec3(mix(col, trim, fill(pane - 0.008 + inside, e)))
  // The glazing bars show from close by.
  col = vec3(mix(col, mix(LAMP, trim, fine * (church ? 0 : 1) * smoothstep(0.005, 0.003, min(abs(at0.x), abs(at0.y - 0.01)))), fill(pane + inside, e)))
  // A house's door is on its long side, a church's in the gable of each porch, the hall's double one at the top of its steps.
  const entry = hall && front && at.z < 0.17 && up.y > 0.1
  const door = up.x < 0 && (church ? roofed > 0.5 && at.w < 0.12 : hall ? entry : roofed < 0.5 && alongX < 0.5 && !quay && !stables && !fence && !(smithy && front)) ? 0 : 1
  const leaf = box(vec2(u, p.y - (hall ? 0.13 : 0.1)), vec2(0), hall ? vec2(0.045, 0.09) : vec2(0.03, 0.08))
  col = vec3(mix(col, trim, fill(leaf - 0.01 + (hall ? door : 1), e)))
  col = vec3(mix(col, WOOD * (1 - 0.6 * fine * smoothstep(0.004, 0.001, abs(u))), fill(leaf + door, e)))
  // The smithy's wide door stands open on the forge's glow.
  const forge = smithy && front && at.z > 0.3 && roofed < 0.5 ? 0 : 1
  const mouth = vec2(u - 0.06, p.y - 0.08)
  col = vec3(mix(col, WOOD * 0.7, fill(box(mouth, vec2(0), vec2(0.1, 0.1)) + forge, e)))
  col = vec3(mix(col, vec3(1, 0.3, 0.05) * (0.5 + 3 * smoothstep(0.12, 0, length(vec2(mouth.x + 0.03, mouth.y + 0.03)))) * (0.8 + 0.2 * sin(T * 9 + sin(T * 5) * 2)), fill(box(mouth, vec2(0), vec2(0.085, 0.085)) + forge, e)))
  // The stables' half doors: shut below with a cross of battens, open and dark above.
  const stall = vec2(u - (floor(u / 0.16) + 0.5) * 0.16, p.y - 0.07)
  const half = vec3(stall.y > 0.012 ? vec3(0.012) : WOOD * (2 + 1.3 * smoothstep(0.009, 0.005, abs(abs(stall.x) - abs(stall.y + 0.032) * 1.2))))
  col = vec3(mix(col, half, fill(box(stall, vec2(0), vec2(0.045, 0.076)) + (stables && front && up.x < 0 && roofed < 0.5 && abs(u) < 0.44 ? 0 : 1), e)))
  // The clock on the hall's turret: a pale face with a dark rim and two hands.
  const face = vec2(u, p.y - 0.94)
  const tower = hall && up.x > 0.7 && at.z > 0.05 && tiled < 0.5 ? 0 : 1
  col = vec3(mix(col, WOOD * 0.4, fill(length(face) - 0.047 + tower, e)))
  col = vec3(mix(col, vec3(0.75, 0.73, 0.65), fill(length(face) - 0.039 + tower, e) * (1 - 0.8 * fine * smoothstep(0.005, 0.003, min(box(face, vec2(0, 0.014), vec2(0, 0.014)), box(face, vec2(0.01, 0), vec2(0.01, 0)))))))
  // A stone footing, or dark posts with the water's dark between them.
  const pile = posts ? 0.15 + smoothstep(0.62, 0.7, abs(fract(u * 9) * 2 - 1)) : 1
  const footing = fence ? 0 : min(fill(p.y - (quay ? 0.07 : hall ? 0.05 : 0.03), e) + (!church && !quay && up.x > 0 && at.z < 0.05 ? 1 : 0), 1)
  col = vec3(mix(col, smithy ? rock : STONE * pile * (posts ? 0.5 : 0.8), footing))
  // Dark close under the eaves and at the ground.
  const deep = mix(1, 0.55, smoothstep(0.09, 0, up.y - p.y) * (quay || fence ? 0 : 1 - roofed)) * mix(0.7, 1, smoothstep(0, 0.12, p.y))
  // The roof: rows of slate or shingle, turf on some houses and the smithy, snow in the cold.
  const laid = vec3(mix(mix(SLATE, TURF, (pose.x > 1.5 && pose.x < 2.5) || (smithy && at.x > 0) ? 1 : 0), WOOD * 0.55, timber ? 1 : 0))
  const roof = vec3(COLD > 0.6 ? vec3(0.72, 0.75, 0.8) : laid * (worn - 0.25 * fine * fract(p.y * 30)))
  col = vec3(tiled > 0.5 && !deck ? roof : col * deep)
  // Between a fence's posts and its two rails the meadow shows.
  const rails = max(smoothstep(0.006 + e, 0.006, abs(abs(p.y - 0.07) - 0.03)), smoothstep(0.05 + 8 * e, 0.05, abs(fract(u * 8) - 0.5)))

  // The way the face looks, turned back into the world.
  return { own: vec3(col), cover: cov * (quay && p.y < 0.07 ? 0.3 + pile : fence ? rails : 1), far: met.x, facing: vec3(facing.x * pose.y - facing.z * pose.z, facing.y, facing.x * pose.z + facing.z * pose.y) }
}
