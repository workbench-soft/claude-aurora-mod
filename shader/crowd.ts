// Draws everyone in `cast` into the trees' picture, after the trees: one upright card each, facing the camera, turned to
// show the figure's side, mirrored to face the way it goes and narrower as it goes toward the camera or away. A ridge
// nearer than the figure hides it. `pinelight` lights the cards: the boats as slot 7, every other figure as slot 8.
import { abs, atan, dot, floor, length, max, min, mix, shapes, size, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { bearBody, bearHead, beastLegs, leopardBody, leopardHead, ramBody, ramHead } from './beasts'
import { paintBoat } from './boats'
import { canidBody, canidHead, foxed, legOf } from './canids'
import { cast } from './cast'
import { cardOf, CAST } from './roster'
import { HORIZON } from './drift'
import { eagle } from './eagle'
import { AHEAD, EYE, RIGHT } from './flight'
import { code, DARK, shadow, STONE, turned, WOOD } from './figure'
import { climber, fisher, flag } from './folk'
import { building } from './houses'
import { land } from './land'
import { pines } from './pines'

/** How narrow each kind may get seen end on: boats and beasts most, people and buildings less. */
const narrowest = (kind: number) => (kind < 0.5 ? 0.35 : kind > 0.5 && kind < 1.5 ? 1 : kind > 7.5 || (kind > 1.5 && kind < 3.5) ? 0.5 : kind > 3.5 && kind < 4.5 ? 0.6 : 0.85)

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
    const b = vec4(spot.b)
    const beast = kind > 7.5 || (kind > 1.5 && kind < 3.5) ? 1 : 0
    const p = vec2(turned(vec2(spot.a.xy), vec2(0), atan(b.w, 1) * beast))
    if (kind < 0.5) {
      return paintBoat(spot, vec2(p * scale), behind)
    }
    const e = (depth * 1.33) / (size.y * scale)
    let fig = vec2(0)
    if (kind < 1.5) {
      fig = vec2(eagle(p, e, b.x, b.y))
    } else if (beast > 0.5) {
      // The four-legged kinds share one drawing of the legs, far pair, body, near pair, head: x a ram, y the leopard, z a wolf or the fox, w the bear.
      const o = vec4(kind < 2.5 ? 1 : 0, kind > 2.5 && kind < 3.5 ? 1 : 0, kind > 7.5 && kind < 9.5 ? 1 : 0, kind > 9.5 ? 1 : 0)
      const fox = kind > 8.5 && kind < 9.5 ? 1 : 0
      const q = vec2(foxed(p, fox))
      const paint = o.y > 0.5 ? STONE : o.z > 0.5 ? legOf(q, fox) : WOOD
      fig = vec2(beastLegs(vec2(0), q, e, b.x, o, fox, 0, paint))
      if (o.x > 0.5) {
        fig = vec2(ramBody(fig, q, e))
      } else if (o.y > 0.5) {
        fig = vec2(leopardBody(fig, q, e, b.x))
      } else if (o.z > 0.5) {
        fig = vec2(canidBody(fig, q, e, b.x, fox))
      } else {
        fig = vec2(bearBody(fig, q, e, b.x))
      }
      fig = vec2(beastLegs(fig, q, e, b.x, o, fox, 1, paint))
      if (o.x > 0.5) {
        fig = vec2(ramHead(fig, q, e, b.y))
      } else if (o.y > 0.5) {
        fig = vec2(leopardHead(fig, q, e, b.x))
      } else if (o.z > 0.5) {
        fig = vec2(canidHead(fig, q, e, b.x, fox))
      } else {
        fig = vec2(bearHead(fig, q, e, b.x))
      }
    } else if (kind < 4.5) {
      fig = vec2(building(p, e, b.x, b.y, b.z))
    } else if (kind < 5.5) {
      fig = vec2(climber(p, e, b.x, b.y, b.z, b.w))
    } else if (kind < 6.5) {
      fig = vec2(flag(p, e, b.x))
    } else {
      fig = vec2(fisher(p, e, b.x, b.y))
    }
    const shade = kind > 1.5 ? shadow(spot.a.xy, 0.5) : 0
    const lit = fig.y > 0.5 || fig.y > shade ? fig.x : code(DARK, 0)
    const clear = 1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(-0.05, 0.05, depth - 0.1 - 0.04 * depth - behind.x)

    return vec4(vec4(depth, lit, 2.9, 1) * (min(max(fig.y, shade), 1) * clear))
  },
)
