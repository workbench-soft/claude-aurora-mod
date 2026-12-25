// Paints one figure of `cast` on its card: a boat, the eagle, a beast, a building, a climber, the flag or a fisher.
// Both views draw their figures with it: the flight's `crowd` and the 2D view's (`shader-fixed/crowd.ts`).
// `spot.a` holds the card's x and y, the depth and the kind plus the size, `spot.b` the pose. `behind` holds in x the depth
// of the nearest land or tree there and in y how much it covers. It answers the color times the cover, and the cover.
import { atan, dot, floor, length, max, min, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Spot } from 'claude-code/shader'
import { bearBody, bearHead, beastLegs, leopardBody, leopardHead, ramBody, ramHead } from './beasts'
import { paintBoat } from './boats'
import { canidBody, canidHead, foxed, legOf } from './canids'
import { PARKED } from './drift'
import { eagle } from './eagle'
import { BLUE, oneOf, RED, RUST, shadow, STONE, turned, WOOD } from './figure'
import { climber, fisher, flag } from './folk'
import { AHEAD, RIGHT } from './flight'
import { building } from './houses'
import { THROWN } from './sunlight'

/** How narrow each kind may get seen end on: boats and beasts most, people and buildings less. */
export const narrowest = (kind: number) => (kind < 0.5 ? 0.35 : kind > 0.5 && kind < 1.5 ? 1 : kind > 7.5 || (kind > 1.5 && kind < 3.5) ? 0.5 : kind > 3.5 && kind < 4.5 ? 0.6 : 0.85)

/** The largest a card may be, its size over its depth, before it is left out: less in the flight, where many stand close at once,
 * and less in a narrow window, where a figure takes a larger share. */
export const CLOSEST = (0.115 + 0.045 * PARKED) * min(1, size.x / (1.5 * size.y))

/** How much larger a card counts for `CLOSEST` than it is: shadows, eagles and beasts have wide cards, so they go sooner. */
export const nearness = (kind: number) => (kind > 7.5 || (kind > 0.5 && kind < 3.5) ? 1.5 : 1)

/** `look` is the pixel's line of sight in the world. */
export const sketch = (spot: Spot, behind: vec4, look: vec3) => {
  const depth = spot.a.z
  const kind = floor(spot.a.w + 0.0001)
  const scale = max(spot.a.w - kind, 0.01)
  const b = vec4(spot.b)
  const flat = kind > 10.5 ? 1 : 0
  const beast = (kind > 7.5 && kind < 10.5) || (kind > 1.5 && kind < 3.5) ? 1 : 0
  const p = vec2(turned(vec2(spot.a.xy), vec2(0), atan(b.w, 1) * beast))
  if (kind < 0.5) {
    return paintBoat(spot, vec2(p * scale), behind)
  }
  // A shadow is seen at a slant, so a pixel takes in more of it.
  const e = (depth * (0.75 + 1.5 * flat)) / (size.y * scale)
  let fig = vec4(0)
  let ground = vec2(depth - 0.1 - 0.04 * depth, 0.05)
  if (kind < 1.5) {
    fig = vec4(eagle(p, e, b.x, b.y))
  } else if (beast > 0.5) {
    // The four-legged kinds share one drawing of the legs, far pair, body, near pair, head: x a ram, y the leopard, z a wolf or the fox, w the bear.
    const o = vec4(kind < 2.5 ? 1 : 0, kind > 2.5 && kind < 3.5 ? 1 : 0, kind > 7.5 && kind < 9.5 ? 1 : 0, kind > 9.5 ? 1 : 0)
    const fox = kind > 8.5 && kind < 9.5 ? 1 : 0
    const q = vec2(foxed(p, fox))
    const paint = oneOf(o.y + 2 * o.z, WOOD, STONE, legOf(q, fox))
    fig = vec4(beastLegs(vec4(0), q, e, b.x, o, fox, 0, paint))
    if (o.x > 0.5) {
      fig = vec4(ramBody(fig, q, e))
    } else if (o.y > 0.5) {
      fig = vec4(leopardBody(fig, q, e, b.x))
    } else if (o.z > 0.5) {
      fig = vec4(canidBody(fig, q, e, b.x, fox))
    } else {
      fig = vec4(bearBody(fig, q, e, b.x))
    }
    fig = vec4(beastLegs(fig, q, e, b.x, o, fox, 1, paint))
    if (o.x > 0.5) {
      fig = vec4(ramHead(fig, q, e, b.y))
    } else if (o.y > 0.5) {
      fig = vec4(leopardHead(fig, q, e, b.x))
    } else if (o.z > 0.5) {
      fig = vec4(canidHead(fig, q, e, b.x, fox))
    } else {
      fig = vec4(bearHead(fig, q, e, b.x))
    }
  } else if (kind < 4.5 || flat > 0.5) {
    // A building's card stands across the view. A shadow's is a spot on the ground, and the line from it toward the sun.
    const side = vec2(vec2(THROWN.y, -THROWN.x) / length(THROWN) * p.x + THROWN * p.y)
    const solid = building(vec3(flat > 0.5 ? vec3(side.x, 0, side.y) : RIGHT * p.x + vec3(0, p.y, 0)), vec3(flat > 0.5 ? vec3(-THROWN.x, 1, -THROWN.y) : look / dot(look, AHEAD)), e, b, flat)
    fig = vec4(solid.fig)
    // The ground hides what stands in it: its foot follows the slope.
    ground = vec2(flat > 0.5 ? ground : vec2(depth + solid.far * scale - 0.005 - 0.005 * depth, 0.012))
  } else if (kind < 5.5) {
    fig = vec4(climber(p, e, b.x, b.y, b.z, oneOf(b.w, RED, BLUE, RUST)))
  } else if (kind < 6.5) {
    fig = vec4(flag(p, e, b.x))
  } else {
    fig = vec4(fisher(p, e, b.x, oneOf(b.y, RED, BLUE, RUST)))
  }
  // A figure that comes close to the camera fades out before its card is left out (`placed`). The fade is short, or a house near the parked camera stays half drawn.
  // Land as near as the figure is the ground it stands on.
  const clear = smoothstep(CLOSEST, CLOSEST - 0.01, (scale / depth) * nearness(kind)) * (1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(-ground.y, ground.y, ground.x - behind.x))
  // The soft dark at its foot lies under the figure.
  const shade = kind > 1.5 && flat < 0.5 && (kind < 3.5 || kind > 4.5) ? shadow(spot.a.xy, 0.5) : 0

  return vec4((fig + vec4(0, 0, 0, shade * (1 - fig.w))) * clear)
}
