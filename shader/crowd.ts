// Draws everyone in `cast` into the trees' picture, after the trees: one upright card each, facing the camera, turned to
// show the figure's side, mirrored to face the way it goes and narrower as it goes toward the camera or away. A ridge
// nearer than the figure hides it. `pinelight` lights the cards: the boats as slot 7, every other figure as slot 8.
import { abs, dot, floor, length, max, min, mix, shapes, size, vec2, vec3, vec4 } from 'claude-code/shader'
import { bear, leopard, ram } from './beasts'
import { paintBoat } from './boats'
import { canid } from './canids'
import { cast } from './cast'
import { cardOf, CAST } from './roster'
import { HORIZON } from './drift'
import { eagle } from './eagle'
import { AHEAD, EYE, RIGHT } from './flight'
import { climber, fisher, flag } from './folk'
import { building } from './houses'
import { land } from './land'
import { pines } from './pines'

/** How narrow each kind may get seen end on: boats and beasts most, people and buildings less. */
const narrowest = (kind: number) => (kind < 0.5 ? 0.35 : kind > 7.5 || (kind > 1.5 && kind < 3.5) ? 0.5 : kind > 3.5 && kind < 4.5 ? 0.6 : 0.85)

export const crowd = shapes(
  { count: 4, instances: CAST, cover: 0.08, draw: 'strip', into: pines, blend: 'over' },
  (vertex, instance) => {
    const who = cast(instance)
    const card = vec4(cardOf(who.kind))
    const rel = vec3(who.at - EYE)
    const depth = dot(rel, AHEAD)
    const side = dot(who.dir, vec2(RIGHT.xz)) / max(length(who.dir), 0.0001)
    const flip = side < 0 ? -1 : 1
    const x = vertex % 2 < 0.5 ? card.x : card.y
    const y = floor(vertex / 2) < 0.5 ? card.z : card.w
    const across = flip * x * who.scale * mix(narrowest(who.kind), 1, abs(side))

    return {
      at: vec4(((dot(rel, RIGHT) + across) * 3 * size.y) / size.x, ((rel.y + y * who.scale) * 1.5 - (0.5 - HORIZON) * depth) * 2, 0, depth),
      a: vec4(x, y, depth, who.kind + who.scale),
      b: vec4(who.pose),
      hide: who.hide || depth < 0.25,
    }
  },
  spot => {
    const behind = vec4(land.sample(spot.uv, 0))
    const depth = spot.a.z
    const kind = floor(spot.a.w + 0.0001)
    const scale = max(spot.a.w - kind, 0.01)
    const p = vec2(spot.a.xy)
    if (kind < 0.5) {
      return paintBoat(spot, vec2(p * scale), behind)
    }
    const e = (depth * 1.33) / (size.y * scale)
    const b = vec4(spot.b)
    let fig = vec2(0)
    if (kind < 1.5) {
      fig = vec2(eagle(p, e, b.x, b.y))
    } else if (kind < 2.5) {
      fig = vec2(ram(p, e, b.x, b.y))
    } else if (kind < 3.5) {
      fig = vec2(leopard(p, e, b.x))
    } else if (kind < 4.5) {
      fig = vec2(building(p, e, b.x, b.y, b.z))
    } else if (kind < 5.5) {
      fig = vec2(climber(p, e, b.x, b.y, b.z, b.w))
    } else if (kind < 6.5) {
      fig = vec2(flag(p, e, b.x))
    } else if (kind < 7.5) {
      fig = vec2(fisher(p, e, b.x, b.y))
    } else if (kind < 9.5) {
      fig = vec2(canid(p, e, b.x, kind - 8))
    } else {
      fig = vec2(bear(p, e, b.x))
    }
    const clear = behind.y < 0.5 || behind.x > depth - 0.1 - 0.04 * depth ? 1 : 0

    return vec4(vec4(depth, fig.x, 2.9, 1) * (min(fig.y, 1) * clear))
  },
)
