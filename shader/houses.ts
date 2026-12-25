// The buildings as solids: the houses by the lake and the river, the climbers' hut and the stave churches. Each is a few boxes,
// some under a pitched roof, and a pixel shows the first one its line of sight meets. So a building turns with the camera,
// each face takes the sun by the way it looks, and the same solids throw the shadow. All sizes are in the building's own length.
// `kind` 0 to 5 is a house by the lake, 6 the hut, 7 and 8 a stave church, 10 and up a house of the painted village.
import { abs, dot, floor, fract, max, min, mix, normalize, sign, sin, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'
import { box, fill, LAMP, LIME, LOFOTEN, OCHRE, oneOf, SLATE, STONE, TURF, WHITE, WOOD } from './figure'
import { COLD } from './seasons'

const PARTS = 9
/** Turns `v` about the upright into the building's own frame, `turn` the way its long side runs. */
const own = (v: vec3, turn: vec2) => vec3(v.x * turn.x + v.z * turn.y, v.y, v.z * turn.x - v.x * turn.y)

/** The building along the line `way` through `from`: its color times its cover, and how far along it stands. `e` is a pixel's size.
 * With `flat` the line runs from a spot on the ground to the sun, and the cover is how much of the sun the building keeps from it. */
export const building = (from: vec3, way: vec3, e: number, pose: vec4, flat: number) => {
  const church = pose.x > 6.5 && pose.x < 8.5
  const line = vec3(own(way, pose.yz) + vec3(0.00001))
  const start = vec3(own(from, pose.yz))
  // Where the line meets the building: `met.x` how far along, `met.y` how thick the building is there, and the part it meets first.
  let met = vec2(9, 0)
  let at = vec4(0)
  let up = vec4(0)
  const per = vec3(1 / line)
  const thin = vec3(abs(per))
  for (let k = 0; k < PARTS; k += 1) {
    // A part: its middle over the ground, its half length and half width. Then its foot, its height, and how steeply its roof
    // falls along z and along x. With a roof the height is that of the eaves. In turn, a church is its gallery's walls and roof,
    // the nave's walls and roof, the turret's walls and roof, the spire, the porch and the chancel. A house is its walls, its roof,
    // the chimney and an annex.
    const long = church ? (k < 0.5 ? 0.45 : k < 1.5 ? 0.5 : k < 2.5 ? 0.35 : k < 3.5 ? 0.4 : k < 4.5 ? 0.1 : k < 5.5 ? 0.15 : k < 6.5 ? 0.05 : 0.15) : k < 0.5 ? 0.45 : k < 1.5 ? 0.47 : k < 2.5 ? 0.05 : 0.15
    const a = vec4(vec2(church ? vec2(k > 7.5 ? 0.45 : 0, k > 6.5 && k < 7.5 ? -0.4 : 0) : k < 1.5 ? vec2(0) : k < 2.5 ? vec2(0.1, 0) : vec2(-0.2, -0.3)), long, long - (church ? (k < 3.5 ? 0.1 : 0) : k < 0.5 ? 0.2 : k < 1.5 ? 0.17 : 0))
    const foot = church ? (k < 0.5 || k > 6.5 ? -0.15 : k < 1.5 ? 0.15 : k < 2.5 ? 0.3 : k < 3.5 ? 0.6 : k < 4.5 ? 0.8 : k < 5.5 ? 1.12 : 1.3) : k < 0.5 || k > 2.5 ? -0.15 : 0.28
    const roofed = church ? k > 4.5 || k - 2 * floor(k / 2) > 0.5 : k > 2.5 || (k > 0.5 && k < 1.5)
    const steep = roofed ? (church ? (k > 5.5 && k < 6.5 ? 6 : 1.6) : 0.8) : 0
    const b = vec4(foot, foot + (roofed && foot > 0 ? 0 : church || k > 0.5 ? 0.35 : 0.46), church && k > 6.5 && k < 7.5 ? 0 : church || k < 2.5 ? steep : 0, church ? (k > 2.5 && k < 3.5 || k > 7.5 ? 0 : steep) : k > 2.5 ? steep : 0)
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
  const cov = smoothstep(0, (2 + flat) * e, met.y)
  if (flat > 0.5 || cov < 0.004) {
    return { fig: vec4(0, 0, 0, cov), far: 0 }
  }
  const p = vec3(start + line * met.x)
  const q = vec2(p.xz - at.xy)
  // How far outside each pair of faces the spot is: the largest is the face it lies on.
  const wall = vec2(abs(q) - at.zw)
  const slope = vec2(up.y + up.wz * (at.zw - abs(q)) - p.y)
  const roofed = up.z + up.w > 0 ? 1 : 0
  const high = roofed * min(up.w > 0 ? slope.x : 9, up.z > 0 ? slope.y : 9) + 9 * (1 - roofed)
  const tiled = high < 0.004 ? 1 : 0
  const alongX = tiled > 0.5 ? (up.w > 0 && (up.z < 0.01 || slope.x < slope.y) ? 1 : 0) : wall.x > wall.y ? 1 : 0
  const steep = max(up.z, up.w)
  const facing = vec3(normalize(vec3(alongX * sign(q.x), 0, (1 - alongX) * sign(q.y)) * (tiled > 0.5 ? steep : 1) + vec3(0, tiled, 0)))
  const u = alongX > 0.5 ? q.y : q.x
  const width = alongX > 0.5 ? at.w : at.z
  const fine = smoothstep(0.02, 0.006, e)
  const third = pose.x - 3 * floor(pose.x / 3)
  const paint = vec3(church ? WOOD * 1.1 : pose.x > 9.5 ? oneOf(third, LIME, LOFOTEN, OCHRE) : oneOf(third, LOFOTEN, OCHRE, LOFOTEN))
  const trim = vec3(church ? WOOD * 1.7 : LIME)
  const worn = fract(sin(floor((tiled > 0.5 ? p.y : u) * 30) * 7.1 + pose.x) * 437) * 0.25 + 0.8
  // The walls: upright boards, a stone footing, corner boards, and a row of small windows, one of them a door.
  let col = vec3(paint * (worn - 0.2 * fine * smoothstep(0.7, 0.9, fract(u * 30))))
  col = vec3(mix(col, trim, fill(min(width - abs(u) - 0.012, high - 0.025), e)))
  const gap = church ? 0.1 : 0.2
  const cell = floor(u / gap)
  const pane = box(vec2(roofed > 0.5 ? u : u - (cell + 0.5) * gap, p.y - (roofed > 0.5 ? up.y + (up.x > 0 ? 0.12 : -0.04) : church ? up.y - 0.1 : 0.17)), vec2(0), church ? vec2(0.012, 0.03) : vec2(0.026, 0.038))
  const inside = roofed > 0.5 || (abs((cell + 0.5) * gap) < width - 0.05 && up.x < 0.7) ? 0 : 1
  col = vec3(mix(col, trim, fill(pane - 0.01 + inside, e)))
  col = vec3(mix(col, LAMP, fill(pane + inside, e)))
  const door = !church && up.x < 0 && roofed < 0.5 && alongX < 0.5 ? 0 : 1
  col = vec3(mix(col, WOOD, fill(box(vec2(u, p.y - 0.1), vec2(0), vec2(0.03, 0.08)) + door, e)))
  col = vec3(mix(col, STONE * 0.5, fill(p.y - 0.03, e) + (!church && up.x > 0 && roofed < 0.5 ? 1 : 0)))
  // Dark close under the eaves and at the ground.
  const deep = mix(1, 0.55, smoothstep(0.09, 0, up.y - p.y) * (1 - roofed)) * mix(0.7, 1, smoothstep(0, 0.12, p.y))
  // The roof: rows of slate or shingle, turf on some houses, snow in the cold.
  const cover = vec3(church ? WOOD * 0.5 : third > 1.5 ? TURF : SLATE)
  const roof = vec3(COLD > 0.6 ? WHITE * 1.4 : cover * (worn - 0.25 * fine * fract(p.y * 30)))
  col = vec3(tiled > 0.5 ? roof : col * deep)
  // The sun by the way the face looks, and the light of the sky from above.
  const light = mix(0.6 + 0.2 * facing.y, 0.32 + 0.16 * facing.y + 0.95 * max(dot(facing, own(SUN, pose.yz)), 0), smoothstep(-0.02, 0.08, ELEV))

  return { fig: vec4(vec4(col * light, 1) * cov), far: met.x }
}
