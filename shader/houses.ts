// The buildings as solids: the houses by the lake and the river, the climbers' hut and the stave churches. Each is a few boxes,
// some under a pitched roof, and a pixel shows the first one its line of sight meets. So a building turns with the camera,
// each face takes the sun by the way it looks, and the same solids throw the shadow. All sizes are in the building's own length.
// The pose's x picks one: 0 a red house, 1 a white one, 2 an ochre one, 3 a shed of bare boards, 7 the stave church, 8 a length of the pier, and 10 a red cabin on posts.
import { abs, dot, floor, fract, max, min, mix, normalize, sign, sin, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { box, DRIFTWOOD, FALU, fill, LAMP, LIME, OCHRE, oneOf, SLATE, STONE, TURF, WOOD } from './figure'
import { SOLID_ROW, SOLIDS } from './pines'
import { COLD } from './seasons'
import { CHURCH } from './solids'
import { CAST_SHADE } from './sunlight'

/** Turns `v` about the upright into the building's own frame, `turn` the way its long side runs. */
const own = (v: vec3, turn: vec2) => vec3(v.x * turn.x + v.z * turn.y, v.y, v.z * turn.x - v.x * turn.y)

/** The building along the line `way` through `from`: its color before any light, its cover, how far along it stands and the way the wall there faces. `e` is a pixel's size.
 * With `flat` the line runs from a spot on the ground to the sun, and the cover is how much of the sun the building keeps from it. */
export const building = (from: vec3, way: vec3, e: number, pose: vec4, flat: number) => {
  const church = pose.x > 6.5 && pose.x < 7.5
  const quay = pose.x > 7.5 && pose.x < 8.5
  const posts = pose.x > 7.5
  const line = vec3(own(way, pose.yz) + vec3(0.0001))
  const start = vec3(own(from, pose.yz))
  // Where the line meets the building: `met.x` how far along, `met.y` how thick the building is there, and the part it meets first.
  let met = vec2(9, 0)
  let at = vec4(0)
  let up = vec4(0)
  const per = vec3(1 / line)
  const thin = vec3(abs(per))
  for (let k = 0; k < CHURCH; k += 1) {
    const cell = 2 * (church ? k : CHURCH + min(k, 3) + (quay ? 4 : 0))
    const a = vec4(SOLIDS.at(vec2(cell, SOLID_ROW)))
    const b = vec4(SOLIDS.at(vec2(cell + 1, SOLID_ROW)))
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
  const cov = smoothstep(0, 2 * e + flat * (0.02 + 0.16 * max(met.x, 0) * step(met.x, 8)), met.y)
  if (flat > 0.5 || cov < 0.004) {
    const foot = box(vec2(start.xz), vec2(0), vec2(church ? vec2(0.6, 0.3) : quay ? vec2(0) : vec2(0.42, 0.25)))

    return { own: vec3(0), cover: flat > 0.5 ? max(cov * CAST_SHADE, 0.5 * smoothstep(0.13, 0, foot)) : 0, far: 0, facing: vec3(0, 1, 0) }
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
  const bare = pose.x > 2.5 && pose.x < 3.5 || quay
  const paint = vec3(mix(mix(oneOf(posts ? 0 : pose.x, FALU, LIME, OCHRE), DRIFTWOOD, bare ? 1 : 0), WOOD * 0.95, church ? 1 : 0))
  const trim = vec3(mix(mix(LIME, DRIFTWOOD * 1.2, bare ? 1 : 0), WOOD * 1.7, church ? 1 : 0))
  const worn = fract(sin(floor((tiled > 0.5 ? p.y : u) * 30) * 7.1 + pose.x) * 43758.5453) * 0.25 + 0.8
  // The walls: upright boards, a stone footing, corner boards, and a row of small windows, one of them a door.
  let col = vec3(paint * (worn - 0.2 * fine * smoothstep(0.7, 0.9, fract(u * 30))))
  col = vec3(mix(col, trim, fill(min(width - abs(u) - 0.009, high - 0.018), e)))
  const gap = church ? 0.1 : 0.2
  const cell = floor(u / gap)
  const pane = box(vec2(roofed > 0.5 ? u : u - (cell + 0.5) * gap, p.y - (roofed > 0.5 ? up.y + (up.x > 0 ? 0.12 : -0.04) : church ? up.y - 0.06 : 0.17)), vec2(0), church ? vec2(0.012, 0.03) : vec2(0.022, 0.032))
  const inside = roofed > 0.5 || (abs((cell + 0.5) * gap) < width - 0.05 && up.x < 0.7) && !quay ? 0 : 1
  col = vec3(mix(col, trim, fill(pane - 0.008 + inside, e)))
  col = vec3(mix(col, LAMP, fill(pane + inside, e)))
  // A house's door is on its long side, a church's in the gable of each porch.
  const door = up.x < 0 && (church ? roofed > 0.5 && at.w < 0.12 : roofed < 0.5 && alongX < 0.5 && !quay) ? 0 : 1
  col = vec3(mix(col, WOOD, fill(box(vec2(u, p.y - 0.1), vec2(0), vec2(0.03, 0.08)) + door, e)))
  // A stone footing, or dark posts with the water's dark between them.
  const pile = posts ? 0.15 + smoothstep(0.62, 0.7, abs(fract(u * 9) * 2 - 1)) : 1
  col = vec3(mix(col, STONE * pile * (posts ? 0.5 : 0.8), min(fill(p.y - (quay ? 0.07 : 0.03), e) + (!church && !quay && up.x > 0 && roofed < 0.5 ? 1 : 0), 1)))
  // Dark close under the eaves and at the ground.
  const deep = mix(1, 0.55, smoothstep(0.09, 0, up.y - p.y) * (quay ? 0 : 1 - roofed)) * mix(0.7, 1, smoothstep(0, 0.12, p.y))
  // The roof: rows of slate or shingle, turf on some houses, snow in the cold.
  const laid = vec3(mix(mix(SLATE, TURF, pose.x > 1.5 && pose.x < 2.5 ? 1 : 0), WOOD * 0.55, church ? 1 : 0))
  const roof = vec3(COLD > 0.6 ? vec3(0.72, 0.75, 0.8) : laid * (worn - 0.25 * fine * fract(p.y * 30)))
  col = vec3(tiled > 0.5 && !deck ? roof : col * deep)

  // The way the face looks, turned back into the world.
  return { own: vec3(col), cover: cov * (quay && p.y < 0.07 ? 0.3 + pile : 1), far: met.x, facing: vec3(facing.x * pose.y - facing.z * pose.z, facing.y, facing.x * pose.z + facing.z * pose.y) }
}
