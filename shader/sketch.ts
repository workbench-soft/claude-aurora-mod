// Paints one figure of `cast` on its card: a beast, the eagle, a person or a boat from its picture in the sheet (`picture`), a building from its
// solids (`houses`), or the shadow one of them throws on the ground.
// Both views draw their figures with it: the flight's `crowd` and the 2D view's (`shader-fixed/crowd.ts`).
// `spot.a` holds the card's x and y, the depth and the kind plus the size: 0 to 11 a row of the sheet, 12 a building, 13 a building's shadow,
// 20 and up a picture's shadow. `spot.b` holds the pose: for a picture its number plus 1, below 0 when mirrored, the one it is mixed with, how
// much of that, and the tip, or for people and boats the paint. `behind` holds in x the depth
// of the nearest land or tree there and in y how much it covers.
// It answers the color before any light, how much it covers, and the way the spot faces in the world.
import { abs, clamp, dot, floor, length, max, min, mix, sin, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Spot } from 'claude-code/shader'
import { furred } from './bodies'
import { T } from './daylight'
import { PARKED } from './drift'
import { dyed } from './dyes'
import { AHEAD, RIGHT } from './flight'
import { building } from './houses'
import { plate } from './picture'
import { COLD } from './seasons'
import { CAST_SHADE, THROWN } from './sunlight'

/** The largest a card may be, its size over its depth, before it is left out: less in the flight, where many stand close at once,
 * and less in a narrow window, where a figure takes a larger share. */
export const CLOSEST = (0.085 + 0.075 * PARKED) * min(1, size.x / (1.5 * size.y))

/** `look` is the pixel's line of sight in the world. */
export const sketch = (spot: Spot, behind: vec4, look: vec3) => {
  const depth = spot.a.z
  const kind = floor(spot.a.w + 0.0001)
  const scale = max(spot.a.w - kind, 0.01)
  const b = vec4(spot.b)
  const p = vec2(spot.a.xy)
  const flat = kind > 12 ? 1 : 0
  // A shadow is seen at a slant, so a pixel takes in more of it.
  const e = (depth * (0.75 + 1.5 * flat)) / (size.y * scale)
  // Land as near as this is the ground the figure stands on. A beast on a steep slope stands well into it.
  let ground = depth - 0.2
  let own = vec3(0)
  let cover = 0
  let facing = vec3(0, 1, 0)
  if (kind > 11 && kind < 14) {
    // A building's card stands across the view. A shadow's is a spot on the ground, and the line from it toward the sun.
    const side = vec2(vec2(THROWN.y, -THROWN.x) / length(THROWN) * p.x + THROWN * p.y)
    const solid = building(vec3(flat > 0.5 ? vec3(side.x, 0, side.y) : RIGHT * p.x + vec3(0, p.y, 0)), vec3(flat > 0.5 ? vec3(-THROWN.x, 1, -THROWN.y) : look / dot(look, AHEAD)), e, b, flat)
    own = vec3(solid.own)
    cover = solid.cover
    facing = vec3(solid.facing)
    // The ground hides what stands in it: its foot follows the slope.
    ground = flat > 0.5 ? ground : depth + solid.far * scale - 0.01
  } else {
    const row = kind - 20 * flat
    const beast = furred(row) ? 1 : 0
    const boat = row > 6 && row < 10 ? 1 : 0
    const wet = p.y < 0 ? boat : 0
    // A rowing boat is seen a little from above, so its picture reaches below the waterline of its middle and it has no mirror image.
    const rowed = row === 9 ? 1 : 0
    const afloat = wet * (1 - rowed)
    // A beast tips with the slope. Under its waterline a boat stands on its head, squashed and wavering.
    // The stranded hull lists to one side. Cut away its broken bow in the picture and shadow.
    const wreck = rowed > 0.5 && b.w < 0
    const tip = wreck ? 0.4 : b.w * beast * (1 - flat)
    const at = vec2(afloat > 0.5 ? vec2(p.x + 0.02 * sin(p.y * 70 + T * 3), p.y * -1.4) : vec2(p.x + p.y * tip, p.y - p.x * tip))
    const seen = vec4(plate(at, row, abs(b.x) - 1, b.y, b.z, e + flat * (0.03 + 0.12 * max(p.y, 0)) + 0.03 * afloat))
    const w = max(seen.w, 0.001)
    const n = vec2(seen.xy / w)
    own = vec3(dyed(row, seen.z / w, beast > 0.5 ? 0 : b.w) * (1 - 0.35 * afloat))
    // What hangs under a body sees little of the sky.
    own = vec3(own * (0.62 + 0.38 * smoothstep(-0.7, 0.3, n.y)))
    facing = vec3(RIGHT * n.x * (b.x < 0 ? -1 : 1) + vec3(0, n.y, 0) - AHEAD * sqrt(max(1 - dot(n, n), 0)))
    // In a shadow, a dark contact lies under the feet too, and on the water round a rowing boat.
    cover = flat + rowed > 0.5 ? max(seen.w * mix(1, CAST_SHADE, flat), 0.4 * smoothstep(1, 0, length(vec2(p.x / 0.5, p.y / 0.14)))) : seen.w * (1 - afloat * (1 - 0.5 * smoothstep(0.7, 0, at.y) * (1 - COLD)))
    if (wreck && at.x > 0.25 + 0.08 * sin(70 * at.y)) {
      cover = 0
    }
    ground = depth - (boat > 0.5 ? 0.2 + 0.12 * depth * wet : 0.5)
  }
  // A figure that comes close to the camera fades out before its card is left out (`placed`). The fade is short, or a house near the parked camera stays half drawn.
  const clear = smoothstep(CLOSEST, CLOSEST - 0.01, scale / depth) * (1 - smoothstep(0.3, 0.7, behind.y) * smoothstep(-0.02, 0.02, ground - behind.x))

  return { own, cover: clamp(cover, 0, 1) * clear, facing, lying: flat }
}
