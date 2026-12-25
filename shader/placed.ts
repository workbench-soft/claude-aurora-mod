// Where the corners of each card of the crowd stand in the world, for both views. The first cards are the shadows of the buildings
// and the beasts, one each, so every figure draws over them. Then each figure of `cast` stands upright, facing the camera.
// A shadow lies on the ground: it starts at its thing's foot, points away from the sun and holds the thing's own
// outline (`sketch`), so it is long with a low sun. Each of its corners sits on the land there.
import { abs, clamp, dot, floor, fract, length, max, min, mix, size, vec2, vec3, vec4 } from 'claude-code/shader'
import { furred } from './bodies'
import { cast } from './cast'
import { HORIZON } from './drift'
import { AHEAD, EYE, farthest, MARGIN, RIGHT } from './flight'
import { heightsAt } from './heights'
import { shapeOf, spreadOf } from './houses'
import { cardOf, CAST, HOMES } from './roster'
import { CLOSEST } from './sketch'
import { THROWN } from './sunlight'

/** The buildings of `roster` that stand on the ground: 22 to 56 and the hut, 9. Then the beasts: 16 to 21, 5 to 8 and 70. Then the boat on land, the statues, the flag and the horses, 62 to 68. */
const BUILDINGS = 36
// The original 54 shadows and the finds, excluding the two birds in flight.
const SHADOWS = 54 + (CAST - 71) - 2
export const PLACED = CAST + SHADOWS

/** A corner: `rel` its place right of, above and ahead of the camera, and what `sketch` reads: `a` the card's x and y, the depth, the kind plus the size
 * (13 a building's shadow, 20 and up a picture's), `b` the pose. */
export const placed = (vertex: number, instance: number) => {
  const flat = instance < SHADOWS
  const n = instance - BUILDINGS
  // The sailing boats and the eagles, 0 to 4, come last: they pass in front of the village. The half avoids rounding at the wrap.
  // The homes between go from the farthest to the nearest, so a near house covers a far one.
  const next = floor((instance - SHADOWS + 5.5) % CAST)
  const who = cast(!flat ? (next > 21 && next < 22 + HOMES ? farthest(next - 22) : next) : n < -1 ? instance + 22 : n < 0 ? 9 : n < 5.5 ? n + 16 : n < 9.5 ? n - 1 : n < 11 ? 70 : n < 18 ? n + 51 : n < 22 ? n + 53 : n + 55)
  const built = who.kind > 11
  const shape = vec4(shapeOf(who.pose.x))
  const spread = vec4(spreadOf(who.pose.x))
  const boat = who.kind > 6 && who.kind < 10
  const church = built && who.pose.x === 7 ? 1 : 0
  // A building's card is as wide as the building looks the way it is turned. A shadow's starts behind the building, so it takes in the ground under it.
  const thrown = vec2(vec2(THROWN.y, -THROWN.x) / length(THROWN))
  const go = who.dir
  const across = vec2(flat ? vec2(built ? thrown : go) : RIGHT.xz)
  const long = dot(across, vec2(who.pose.yz))
  const deep = dot(across, vec2(-who.pose.z, who.pose.y))
  // Its walls with the roof, and the annex or the porch on one side.
  const half = spread.x * abs(long) + spread.y * abs(deep)
  const annex = who.pose.x < 4 || who.pose.x === 7 ? -0.2 * long - 0.3 * deep : who.pose.x === 4 ? 0.28 * long - 0.32 * deep : 0
  const own = vec4(cardOf(who.kind, who.pose.x))
  const card = vec4(built ? vec4(min(-half, annex - 0.21), max(half, annex + 0.21), (flat ? -0.12 : -0.07) - 0.3 * spread.y, shape.w + (flat ? -0.08 : 0) + who.pose.w * 0.5 * (flat ? 0 : 1)) : flat ? vec4(own.xy, -0.14, min(own.w, 0.95)) : own)
  const side = dot(go, vec2(RIGHT.xz))
  const mid = vec3(who.at - EYE)
  const far = dot(mid, AHEAD)
  // The app drops the whole draw once its cards fill more than its `cover` of the window. So an upright card ends at the window's
  // edge, and a card is left out where it lies outside the view, or so close that it would fill a fifth of it: `sketch` has faded it out by then.
  const edge = MARGIN * size.x / (3 * size.y) * far
  const sill = HORIZON / 1.5 * far
  // A stave church's card narrows toward its spire: a smaller card leaves more of the draw's `cover` to the others.
  const top = floor(vertex / 2)
  const x = (vertex % 2 < 0.5 ? card.x : card.y) * (1 - 0.6 * top * church)
  // A beast or a person seen end on looks shorter. A boat has a picture for each way it can lie.
  const mirrored = side < 0 ? -1 : 1
  const narrow = built || flat ? 1 : mirrored * (!furred(who.kind) ? 1 : mix(0.55, 1, abs(side)))
  const place = dot(mid, RIGHT)
  const reach = x * who.scale * narrow
  const aside = flat || church > 0.5 ? reach : clamp(reach, -edge - place, edge - place)
  const high = (top < 0.5 ? card.z : card.w) * who.scale
  const up = flat ? high : clamp(high, -sill - mid.y, 0.6 * far - mid.y)
  const lies = vec2(who.at.xz + across * reach + THROWN * up)
  const at = vec3(flat ? vec3(lies.x, vec4(heightsAt(lies)).x, lies.y) : vec3(who.at + RIGHT * aside + vec3(0, up, 0)))
  const from = vec3(at - EYE)
  const depth = dot(from, AHEAD)
  const swing = 3.5 - 3.49 * dot(go, vec2(AHEAD.xz))
  const turned = vec3(boat ? vec3(floor(swing), floor(swing) + 1, fract(swing)) : who.pose.xyz)
  const pose = vec4(built ? who.pose : vec4((turned.x + 1) * mirrored, turned.yz, who.pose.w))

  // On a steep slope a beast's shadow is seen edge on, as a thin dark line, so it is left out. A window about as
  // wide as it is high goes without shadows: there they would take the draw past its `cover`, and the app would drop every figure.
  return { rel: vec3(dot(from, RIGHT), from.y, depth), a: vec4(aside / (who.scale * narrow), up / who.scale, depth, (flat ? (built ? 13 : 20 + who.kind) : who.kind) + who.scale), b: vec4(pose), hide: who.hide || (flat && (size.x < 1.1 * size.y || (furred(who.kind) && abs(who.pose.w) > 0.35))) || depth < 0.4 || who.scale > CLOSEST * far || abs(place) > edge + (flat ? 1.5 : built ? 0.67 : 1.2) * who.scale || mid.y + (flat ? 0.3 : card.w) * who.scale < -sill }
}
