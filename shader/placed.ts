// Where the corners of each card of the crowd stand in the world, for both views. The first cards are the buildings' shadows,
// one a building, so every figure draws over them. Then each figure of `cast` stands upright, facing the camera.
// A shadow lies on the ground: it starts at its building's foot, points away from the sun and holds the building's own
// outline (`sketch`), so it is long with a low sun. Each of its corners sits on the land there.
import { abs, clamp, dot, floor, length, max, mix, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { cast } from './cast'
import { ELEV, SUN } from './daylight'
import { AHEAD, EYE, RIGHT } from './flight'
import { heightsAt } from './heights'
import { cardOf, CAST } from './roster'
import { CLOSEST, narrowest, nearness } from './sketch'

/** The buildings of `roster`: 22 to 37, 42 to 53 and the hut, 9. */
const BUILDINGS = 29
export const PLACED = CAST + BUILDINGS
/** The way the shadows fall, as long as they are for a building 1 high. At noon the sun stands behind the camera at home, and they fall toward it, short. */
const AWAY = vec2(-SUN.x, -max(SUN.z, 0.12))
const THROWN = vec2((AWAY / length(AWAY)) * clamp(length(vec2(SUN.xz)) / max(ELEV, 0.05), 0.9, 1.9))
/** How dark the shadows are: none once the sun is down. */
export const CAST_SHADE = smoothstep(0, 0.06, ELEV) * 0.45

/** A corner: `rel` its place right of, above and ahead of the camera, and what `sketch` reads: `a` the card's x and y, the depth, the kind (11 a shadow) plus the size, `b` the pose. */
export const placed = (vertex: number, instance: number) => {
  const flat = instance < BUILDINGS
  const who = cast(flat ? (instance < 15.5 ? instance + 22 : instance < 27.5 ? instance + 26 : 9) : instance - BUILDINGS)
  // A house is lower and narrower than a stave church, and its shadow needs no room for the smoke.
  const built = who.kind > 3.5 && who.kind < 4.5 ? 1 : 0
  const house = abs(who.pose.x - 7.5) > 1 ? built : 0
  const card = vec4(vec4(cardOf(who.kind)) * mix(vec4(1), vec4(0.88, 0.88, 1, flat ? 0.56 : 0.66), house))
  const side = dot(who.dir, vec2(RIGHT.xz)) / max(length(who.dir), 0.0001)
  // A stave church's card narrows toward its spire: a smaller card leaves more of the draw's `cover` to the others.
  const spire = built - house
  const top = floor(vertex / 2)
  const x = vertex % 2 < 0.5 ? card.x + 0.36 * top * spire : card.y + (0.09 - 0.59 * top) * spire
  const y = top < 0.5 ? (flat ? 0 : card.z) : card.w
  const across = (side < 0 ? -1 : 1) * x * who.scale * mix(narrowest(who.kind), 1, abs(side))
  const lies = vec2(who.at.xz + (vec2(THROWN.y, -THROWN.x) / length(THROWN)) * (x * who.scale) + THROWN * (y * who.scale))
  const at = vec3(flat ? vec3(lies.x, vec4(heightsAt(lies)).x, lies.y) : vec3(who.at + RIGHT * across + vec3(0, y * who.scale, 0)))
  const from = vec3(at - EYE)
  // The app drops the whole draw once its cards fill more than its `cover` of the window. So a card is left out where its figure
  // stands off to the side, or so close that it would fill a fifth of the view: `sketch` has faded it out by then.
  const mid = vec3(who.at - EYE)
  const far = dot(mid, AHEAD)
  const depth = dot(from, AHEAD)

  return { rel: vec3(dot(from, RIGHT), from.y, depth), a: vec4(x, y, depth, (flat ? 11 : who.kind) + who.scale), b: vec4(who.pose), hide: who.hide || depth < 0.4 || who.scale * nearness(flat ? 11 : who.kind) > CLOSEST * far || abs(dot(mid, RIGHT)) > (size.x / (3 * size.y)) * far + (flat ? 3 : 1.3) * who.scale || (flat && ELEV < 0) }
}
