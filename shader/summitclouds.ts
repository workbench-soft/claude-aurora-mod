// The day's clouds, with volume: heaps with a flat base that hang in the world over the land and drift on the wind.
// Each pixel's line of sight takes a walk through the layer they fill and adds up how thick the cloud is and how much sun gets
// to it, so a heap has a lit side, a dark base and a round top, and shows its other sides as the camera flies past.
// Some days a heap sits on each summit, and on some a stack of smooth lens clouds, like the roofs of a pagoda.
import { abs, cos, dot, exp, floor, max, min, mix, normalize, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { SUN, T } from './daylight'
import { EYE } from './flight'
import { noise2 } from './noise'
import { CAPS, CLOUDS, LENS, WIND } from './weather'

/** The heights the clouds fill, and how far from the eye they still show. */
const FLOOR = 3.5
const CEILING = 6.3
const FARTHEST = 40
const HOPS = 8
const DRIFT = vec2(vec2(cos(WIND), sin(WIND)) * T * 0.012)
/** Over the ground, the way the light comes from. It keeps some height, so a low sun still lights the tops. */
const TO_LIGHT = vec3(normalize(vec3(SUN.x, max(SUN.y, 0) + 0.3, SUN.z)) * 0.45)
/** The two highest summits. */
const PEAK_LEFT = vec3(-3.31, 3.93, 13.69)
const PEAK_RIGHT = vec3(1.31, 3.63, 12.31)

/** How deep inside a cloud a point is, before its bulges: above zero inside. `fine` adds the smaller of its two waves. */
const heap = (at: vec3, fine: number) => {
  const xz = vec2(at.xz + DRIFT)
  const left = vec2(at.xz - PEAK_LEFT.xz)
  const right = vec2(at.xz - PEAK_RIGHT.xz)
  const held = CAPS * exp(-0.9 * min(dot(left, left), dot(right, right)))
  const up = at.y - 4.6 + held
  const wide = noise2(vec2(xz * 0.3)) * 0.6 + fine * 0.4

  return min(2 * (wide - 0.9 + 0.5 * CLOUDS + 0.35 * held) - 0.4 * max(up, 0), up * 0.8 - 0.12)
}
/** The bulges of its surface, with sharp creases between them, as on a cauliflower. */
const bulges = (at: vec3) => abs(2 * noise2(vec2(at.xz * 1.7 + DRIFT + at.y * vec2(1.3, -1.6))) - 1) * 0.2 + abs(2 * noise2(vec2(at.xz * 4.3 + at.y * vec2(-3.7, 3.3))) - 1) * 0.09

/** The lens clouds: three flat smooth ones over each summit, the widest at the bottom, laid over what the line of sight has found. */
const lenses = (ray: vec3, found: vec4) => {
  let sum = vec4(found)
  for (let i = 0; i < 6; i += 1) {
    const level = floor(i / 2)
    const wide = vec3(1.6 - 0.35 * level, 0.13, 1.6 - 0.35 * level)
    const off = vec3((EYE - (i % 2 < 0.5 ? PEAK_LEFT : PEAK_RIGHT) - vec3(0.15 * level, 0.1 + 0.27 * level, 0)) / wide)
    const way = vec3(ray / wide)
    // Where the line passes closest to the middle, in a frame that makes the lens a ball.
    const s = max(-dot(off, way) / dot(way, way), 0)
    const near = vec3(off + way * s)
    const cover = LENS * 0.92 * smoothstep(1, 0.35, dot(near, near)) * smoothstep(1, 3, 1.5 * s)
    sum = vec4(mix(sum, vec4(smoothstep(-0.8, 0.7, near.y), 1.5 * s, 0, 1), cover))
  }

  return sum
}

/** What a line of sight finds: x light times cover, y how far ahead times cover, w the cover. `shift` moves the stops of the walk
 * by half a hop on every other pixel: the picture blends neighbours, so it shows twice the stops. */
export const heaps = (ray: vec3, shift: number) => {
  const climb = abs(ray.y) < 0.001 ? 0.001 : ray.y
  const a = (FLOOR - EYE.y) / climb
  const b = (CEILING - EYE.y) / climb
  const from = max(min(a, b), 0.2)
  const to = min(max(a, b), from + 6)
  let sum = vec3(0)
  if (to > from && from < FARTHEST / 1.5) {
    const hop = (to - from) / HOPS
    for (let i = 0; i < HOPS; i += 1) {
      const s = from + hop * (i + 0.25 + shift)
      const at = vec3(EYE + ray * s)
      const fine = noise2(vec2((at.xz + DRIFT) * 0.77 + 3.7))
      const thick = heap(at, fine) + bulges(at)
      if (thick > 0 && sum.z < 0.98) {
        const lit = exp(-5 * max(heap(vec3(at + TO_LIGHT), fine) + 0.12, 0)) * (0.4 + 0.6 * smoothstep(4.5, 5.5, at.y + CAPS))
        const more = (1 - sum.z) * (1 - exp(-16 * thick * hop)) * smoothstep(FARTHEST, FARTHEST * 0.5, 1.5 * s) * smoothstep(0.7, 2.5, 1.5 * s)
        sum = vec3(sum + vec3(lit, 1.5 * s, 1) * more)
      }
    }
  }

  return vec4(lenses(ray, vec4(sum.xy, 0, sum.z)))
}
