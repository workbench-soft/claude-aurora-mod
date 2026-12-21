// The land as the camera sees it, rebuilt every frame so the camera can fly. `strata` holds the land's
// height on upright planes that face the camera, one column per strip of the screen. `skyline` is the
// steepest slope seen so far along each column, so a pixel can search for where its ray meets the land.
import { buffer, dot, floor, length, mix, pow, size, smoothstep, turn, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { AHEAD, EYE, RIGHT } from './flight'
import { HEIGHTS_STEP, heightsAt } from './heights'

export const COLUMNS = 448
export const PLANES = 768
/** Planes come in runs of 8; `skyline` has one texel a run. */
export const RUNS = 96
/** The planes stand in four blocks, each twice as far apart as the one before: close to the camera a coarse
 * gap shows as teeth on the ridges that change every frame. Each block stands on its own fixed grid in the
 * world, so ridges hold still as the camera moves on. */
const FINE = 0.0125
const START = dot(vec2(EYE.xz), vec2(AHEAD.xz))
const NEAR = floor(START / FINE) + 24
const MIDDLE = floor((NEAR + 193) / 2)
const FAR = floor((MIDDLE + 193) / 2)
const LAST = floor((FAR + 257) / 2)
/** How far ahead of the camera a plane stands: 192 planes 0.0125 apart, 192 at 0.025, 256 at 0.05, 128 at 0.1, out to about 33. */
export const depthOf = (plane: number) =>
  (plane < 192 ? NEAR + plane : plane < 384 ? (MIDDLE + plane - 192) * 2 : plane < 640 ? (FAR + plane - 384) * 4 : (LAST + plane - 640) * 8) * FINE - START

/** x height, y the slope from the eye up to it, z the plane's number. */
export const strata: Buffer = buffer({ size: [COLUMNS, PLANES], float: 32, filter: 'linear' }, p => {
  const across = ((p.uv.x - 0.5) * size.x) / size.y
  const depth = depthOf(p.cell.y)
  // The reach widens with the gap between samples, across and in depth, so a crest keeps its height as the camera turns.
  // The gap grows over a stretch before each block's first plane: a step there would jump as the block moves on.
  const gap = 0.0125 + 0.0125 * smoothstep(1.9, 2.65, depth) + 0.025 * smoothstep(6.2, 7.45, depth) + 0.05 * smoothstep(17.5, 20.25, depth)
  const reach = length(vec2(gap, (depth * size.x) / (size.y * 1.5 * COLUMNS))) / HEIGHTS_STEP
  const h = vec4(heightsAt(vec2(EYE.xz + (AHEAD.xz + RIGHT.xz * (across / 1.5)) * depth)))
  const height = reach < 1 ? mix(h.x, h.y, smoothstep(0.75, 1, reach)) : mix(h.y, h.z, smoothstep(1.5, 2, reach))

  return vec4(height, (height - EYE.y) / depth, p.cell.y, 1)
})

/** The steepest slope in each run of 8 planes, and the plane it stands on. */
export const runs: Buffer = buffer({ size: [COLUMNS, RUNS], float: 32, filter: 'linear' }, p => {
  let best = vec2(-1000, 0)
  for (let k = 0; k < 8; k += 1) {
    const s = vec4(strata.at(vec2(p.cell.x, p.cell.y * 8 + k)))
    if (s.y > best.x) {
      best = vec2(s.yz)
    }
  }

  return vec4(best, 0, 1)
})

/** A running maximum along depth, by doubling: after 7 turns each texel holds the steepest slope up to its run. */
export const skyline: Buffer = buffer({ size: [COLUMNS, RUNS], float: 32, filter: 'linear', repeat: 7 }, p => {
  const stride = pow(2, turn)
  const back = vec2(p.cell.x, p.cell.y - stride)
  const here = vec4(turn < 0.5 ? runs.at(p.cell) : skyline.at(p.cell))
  const before = vec4(turn < 0.5 ? runs.at(back) : skyline.at(back))

  return before.x > here.x ? before : here
})
