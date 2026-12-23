// Draws everyone in the flight's `cast` into the 2D view, each painted by the flight's `sketch`: the same boats, eagles,
// beasts, people and villages, at the same places. Each is one upright card facing the standing camera, drawn every frame
// into `figures` on the baked land's frame, so `landUV` slides it with the land. Land or a tree nearer than the figure hides it.
//   figures: x depth, y shade, z slot, all times w, the cover (`sketch`)
import { abs, buffer, dot, floor, length, max, min, mix, shapes, size, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { cast } from '../shader/cast'
import { cardOf, CAST } from '../shader/roster'
import { narrowest, sketch } from '../shader/sketch'
import { pines } from './pines'
import { depthOf, relief } from './relief'
import { AHEAD, bakedView, EYE, MARGIN, MARGIN_Y, RIGHT } from './terrain'

export const figures: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 })

/** The nearest land or tree along the baked ray at `uv`: x its depth ahead, y how much it covers. */
const blocker = (uv: vec2) => {
  const ahead = bakedView(vec2(uv * size)).z
  const r = vec4(relief.sample(uv))
  const tree = vec4(pines.sample(uv))
  const land = r.z > 0.5 ? depthOf(r) * ahead : 1000
  const wood = tree.x > 0.5 ? tree.y * 32 * ahead : 1000

  return vec4(min(land, wood), max(r.z, tree.x), 0, 0)
}

export const crowd = shapes(
  { count: 4, instances: CAST, cover: 0.08, draw: 'strip', into: figures, blend: 'over', clear: true },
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

    // The flight's lens with the horizon at 0.29, drawn on the baked frame, which is `MARGIN` wider and `MARGIN_Y` taller.
    return {
      at: vec4((((dot(rel, RIGHT) + across) * 3 * size.y) / size.x) / MARGIN, (((rel.y + y * who.scale) * 1.5 - 0.21 * depth) * 2) / MARGIN_Y, 0, depth),
      a: vec4(x, y, depth, who.kind + who.scale),
      b: vec4(who.pose),
      hide: who.hide || depth < 0.25,
    }
  },
  spot => sketch(spot, blocker(spot.uv)),
)
