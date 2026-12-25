// Where the corners of each card of the crowd stand in the world, for both views. The first cards are the buildings' shadows,
// one a building, so every figure draws over them. Then each figure of `cast` stands upright, facing the camera.
// A shadow lies on the ground: it starts at its building's foot, points away from the sun and holds the building's own
// outline (`houses`), so it is long with a low sun. Each of its corners sits on the land there.
import { abs, clamp, dot, floor, length, max, min, mix, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { cast } from './cast'
import { ELEV } from './daylight'
import { AHEAD, EYE, RIGHT } from './flight'
import { heightsAt } from './heights'
import { cardOf, CAST } from './roster'
import { CLOSEST, narrowest, nearness } from './sketch'
import { THROWN } from './sunlight'

/** The buildings of `roster`: 22 to 37, 42 to 53 and the hut, 9. */
const BUILDINGS = 29
export const PLACED = CAST + BUILDINGS
/** How dark the shadows are: none once the sun is down. */
export const CAST_SHADE = smoothstep(0, 0.06, ELEV) * 0.45

/** A corner: `rel` its place right of, above and ahead of the camera, and what `sketch` reads: `a` the card's x and y, the depth, the kind (11 a shadow) plus the size, `b` the pose. */
export const placed = (vertex: number, instance: number) => {
  const flat = instance < BUILDINGS
  const who = cast(flat ? (instance < 15.5 ? instance + 22 : instance < 27.5 ? instance + 26 : 9) : instance - BUILDINGS)
  const built = who.kind > 3.5 && who.kind < 4.5
  const church = built && abs(who.pose.x - 7.5) < 1 ? 1 : 0
  // A building's card is as wide as the building looks the way it is turned. A shadow's starts behind the building, so it takes in the ground under it.
  const across = vec2(flat ? vec2(THROWN.y, -THROWN.x) / length(THROWN) : RIGHT.xz)
  const wide = min(0.6 * abs(dot(across, vec2(who.pose.yz))) + 0.52 * abs(dot(across, vec2(-who.pose.z, who.pose.y))), 0.67)
  const card = vec4(built ? vec4(-wide, wide, flat ? -0.36 : -0.17, 0.64 + 0.88 * church) : vec4(cardOf(who.kind)))
  const side = dot(who.dir, vec2(RIGHT.xz)) / max(length(who.dir), 0.0001)
  const mid = vec3(who.at - EYE)
  const far = dot(mid, AHEAD)
  // The app drops the whole draw once its cards fill more than its `cover` of the window. So an upright card ends at the window's
  // edge, and a card is left out where it lies outside the view, or so close that it would fill a fifth of it: `sketch` has faded it out by then.
  const edge = (size.x / (3 * size.y) + 0.02) * far
  // A stave church's card narrows toward its spire: a smaller card leaves more of the draw's `cover` to the others.
  const top = floor(vertex / 2)
  const x = (vertex % 2 < 0.5 ? card.x : card.y) * (1 - 0.45 * top * church)
  const narrow = built ? 1 : (side < 0 ? -1 : 1) * mix(narrowest(who.kind), 1, abs(side))
  const place = dot(mid, RIGHT)
  const reach = x * who.scale * narrow
  const aside = flat || church > 0.5 ? reach : clamp(reach, -edge - place, edge - place)
  const high = (top < 0.5 ? card.z : card.w) * who.scale
  const up = flat ? high : clamp(high, -0.29 * far - mid.y, 0.6 * far - mid.y)
  const lies = vec2(who.at.xz + (vec2(THROWN.y, -THROWN.x) / length(THROWN)) * reach + THROWN * up)
  const at = vec3(flat ? vec3(lies.x, vec4(heightsAt(lies)).x, lies.y) : vec3(who.at + RIGHT * aside + vec3(0, up, 0)))
  const from = vec3(at - EYE)
  const depth = dot(from, AHEAD)

  return { rel: vec3(dot(from, RIGHT), from.y, depth), a: vec4(aside / (who.scale * narrow), up / who.scale, depth, (flat ? 11 : who.kind) + who.scale), b: vec4(who.pose), hide: who.hide || depth < 0.4 || who.scale * nearness(flat ? 11 : who.kind) > CLOSEST * far || abs(place) > edge + (flat ? 2 : built ? 0.67 : 1.3) * who.scale || mid.y + (flat ? 0.3 : card.w) * who.scale < -0.29 * far || (flat && ELEV < 0) }
}
