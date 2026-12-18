// Where each pixel's ray meets the land, every frame: a search over `skyline` for the first run of
// planes the ray dips under, a scan of that run, and the crossing between two planes.
//   land: x depth ahead of the camera, y how much of the pixel the land covers
//   lay: the ground there, looked up in the atlas once here: a lookup at a worked out place is dear in the picture.
//        Under half size it is still finer than the atlas out to the summits.
import { buffer, clamp, floor, max, mix, size, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { atlasAt } from './atlas'
import { EYE, lens } from './flight'
import { COLUMNS, depthOf, PLANES, RUNS, skyline, strata } from './strata'

export const land: Buffer = buffer({ scale: 0.6, filter: 'linear', float: 16 }, p => {
  const slope = (p.uv.y - 0.29) / 1.5
  let lo = -1
  let hi = RUNS
  for (let i = 0; i < 7; i += 1) {
    const mid = floor((lo + hi) * 0.5)
    if (mid > lo && mid < hi) {
      if (skyline.sample(vec2(p.uv.x, (mid + 0.5) / RUNS), 0).x >= slope) {
        hi = mid
      } else {
        lo = mid
      }
    }
  }
  if (hi >= RUNS) {
    // The ray clears every ridge. One that only just clears the highest keeps a soft edge.
    const last = skyline.sample(vec2(p.uv.x, (RUNS - 0.5) / RUNS), 0).x
    const crest = skyline.at(vec2(floor(p.uv.x * COLUMNS), RUNS - 1)).y
    const width = 2 / (1.5 * size.y)

    return vec4(depthOf(crest), clamp(1 - (slope - last) / width, 0, 1), 0, 0)
  }
  let above = vec4(strata.sample(vec2(p.uv.x, (max(hi * 8 - 1, 0) + 0.5) / PLANES), 0))
  let below = vec4(above)
  let top = vec4(0, -1000, 0, 0)
  let found = 0
  for (let k = 0; k < 8; k += 1) {
    if (found < 0.5) {
      const s = vec4(strata.sample(vec2(p.uv.x, (hi * 8 + k + 0.5) / PLANES), 0))
      below = vec4(s)
      top = vec4(s.y > top.y ? s : top)
      if (s.y >= slope) {
        found = 1
      } else {
        above = vec4(s)
      }
    }
  }
  const from = depthOf(above.z)
  const to = depthOf(below.z)
  const gapAbove = EYE.y + slope * from - above.x
  const gapBelow = EYE.y + slope * to - below.x
  // Between two columns the search can land on a run its blend never dips under: take the run's crest.
  const depth = found > 0.5 ? mix(from, to, clamp(gapAbove / max(gapAbove - gapBelow, 0.000001), 0, 1)) : depthOf(top.z)

  return vec4(depth, 1, 0, 0)
})

/** xz the ground's slope east and north, y how far it faces up, w its forest cover. */
export const lay: Buffer = buffer({ scale: 0.44, filter: 'linear', float: 16 }, p =>
  atlasAt(vec2(EYE.xz + lens(p.point).xz * (land.at(p.cell).x / 1.5))),
)
