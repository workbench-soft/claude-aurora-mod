// Draws everyone in `cast` into the trees' picture, after the trees, each painted by `sketch`: one upright card each, facing the camera, turned to
// show the figure's side, mirrored to face the way it goes and narrower as it goes toward the camera or away. A ridge
// nearer than the figure hides it. `pinelight` lights the cards: the boats as slot 7, every other figure as slot 8.
import { abs, dot, floor, length, max, mix, shapes, size, vec2, vec3, vec4 } from 'claude-code/shader'
import { cast } from './cast'
import { cardOf, CAST } from './roster'
import { HORIZON } from './drift'
import { AHEAD, EYE, RIGHT } from './flight'
import { land } from './land'
import { pines } from './pines'
import { narrowest, sketch } from './sketch'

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
  spot => sketch(spot, vec4(land.sample(spot.uv, 0))),
)
