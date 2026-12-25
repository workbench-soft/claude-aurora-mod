// The far ranges: seven ridgelines behind the land, each one paler than the one
// in front of it, with mist at its foot. Each one has a place in the world,
// worked out once a frame for each screen column, so they cost little.
import { abs, atan, buffer, clamp, dot, mix, PI, pow, sign, size, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { DAYLIGHT, NIGHT, TWILIGHT } from './daylight'
import { AHEAD, EYE, RIGHT, YAW } from './flight'
import { fogBand } from './fog'
import { noise1 } from './noise'

/** A ridgeline along x: sharp crests, each octave strongest where the last one peaked. */
const ridgeline = (at: vec2) => {
  let x = at
  let sum = vec2(0)
  let gain = 0.6
  let weight = vec2(1)
  for (let i = 0; i < 5; i += 1) {
    const crest = 1 - abs(noise1(x) * 2 - 1)
    sum = vec2(sum + gain * crest * crest * weight)
    weight = vec2(clamp(crest * crest * 1.6, 0, 1))
    gain *= 0.45
    x = vec2(x * 2.03 + 1.7)
  }

  return sum
}

/** Where range `k`'s crest shows in the screen column that looks along `way`, a level ray 1.5 long forward. The range stands on a circle round the home view. */
const crestAt = (way: vec2, k: number) => {
  const far = 480 - 55 * k
  const along = dot(EYE.xz, way)
  const span = dot(way, way)
  const reach = (sqrt(along * along - span * (dot(EYE.xz, EYE.xz) - far * far)) - along) / span
  const hit = vec2(EYE.xz + way * reach)
  // The place along the circle, scaled so the home view keeps its old picture.
  const a = atan(hit.x, hit.y)
  const s = 1.5 * a + 0.8
  // Behind home the circle closes: there the crest blends with the same crest a full turn on, so the two ends meet.
  const back = 0.5 * smoothstep(2.6, PI, abs(a))
  const sample = vec2(s, s - 3 * PI * sign(a))
  const curve = ridgeline(vec2(sample * (1.7 + 0.3 * k) + k * 11))
  const ridge = mix(curve.x, curve.y, back)
  // West of home the crests stand lower. That fades out behind home too, or the two ends meet at a step.
  const rise = 0.16 - 0.06 * smoothstep(0.75, 0.1, s) * (1 - 2 * back) - 0.018 * k + (0.11 - 0.006 * k) * (ridge - 0.3)

  return 0.29 + ((rise * far) / 1.5 + 1.7 - EYE.y) / reach
}

/** Every range's crest for each screen column, worked out once a frame: ranges 0 to 3 in the bottom row, 4 to 6 in the top with the column's bearing. */
export const crests: Buffer = buffer({ size: [2048, 2], float: 32, filter: 'linear' }, p => {
  const across = ((p.uv.x - 0.5) * size.x) / size.y
  const way = vec2(RIGHT.xz * across + AHEAD.xz * 1.5)
  const k = p.cell.y * 4

  // One loop, so the shader holds the crest's code once, not seven times.
  let v = vec4(0, 0, 0, 1.5 * (YAW + atan(across, 1.5)) + 0.8)
  for (let i = 0; i < 4; i += 1) {
    if (i < 3 || k < 1) {
      v[i] = crestAt(way, k + i)
    }
  }

  return v
})

/** Paints the ranges over the sky, far to near. `haze` is the horizon's color, `tint` the fog's. */
export const farRanges = (under: vec3, haze: vec3, tint: vec3, Y: number, u: number) => {
  // No crest climbs higher than this on the screen, even at the edge of a wide window.
  if (Y > 0.64) {
    return under
  }
  let col = vec3(under)
  const blue = vec3(vec3(0.035, 0.07, 0.13) * (DAYLIGHT + 0.8 * TWILIGHT) + vec3(0.006, 0.01, 0.02) * NIGHT)
  const deep = vec3(mix(vec3(haze * 0.3), blue, 0.65))
  const edge = 1.2 / size.y
  const far = vec4(crests.sample(vec2(u, 0.25), 0))
  const near4 = vec4(crests.sample(vec2(u, 0.75), 0))
  for (let k = 0; k < 7; k += 1) {
    const near = k / 6
    const crest = k < 4 ? far[k]! : near4[k - 4]!
    col = vec3(fogBand(col, tint, near4.w, Y, crest - 0.004, k))
    // The farthest range is barely darker than the sky.
    let range = vec3(mix(haze, deep, 0.04 + 0.48 * pow(near, 1.6)))
    // Mist at the foot of each range: paler toward its base.
    range = vec3(mix(range, vec3(haze * 1), 0.85 * smoothstep(0, 0.16, crest - Y) * (1 - 0.45 * near)))
    col = vec3(mix(col, range, smoothstep(edge, -edge, Y - crest)))
  }

  return col
}
