// The land as the camera sees it, rebuilt every frame so the camera can fly. `strata` holds the land's
// height on upright planes that face the camera, one column per strip of the screen. `skyline` is the
// steepest slope seen so far along each column, so a pixel can search for where its ray meets the land.
import { buffer, dot, floor, pow, size, turn, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { AHEAD, EYE, RIGHT } from './flight'
import { ground } from './terrain'

export const COLUMNS = 448
export const PLANES = 768
/** Planes come in runs of 8; `skyline` has one texel a run. */
export const RUNS = 96
/** The planes stand this far apart, at fixed places in the world, so ridges hold still as the camera moves on. */
const PLANE_GAP = 0.05
const ALONG = dot(vec2(EYE.xz), vec2(AHEAD.xz)) / PLANE_GAP
/** How far ahead of the camera a plane stands. */
export const depthOf = (plane: number) => (floor(ALONG) + 6 - ALONG + plane) * PLANE_GAP

/** x height, y the slope from the eye up to it, z the plane's number. */
export const strata: Buffer = buffer({ size: [COLUMNS, PLANES], float: 32, filter: 'linear' }, p => {
  const across = ((p.uv.x - 0.5) * size.x) / size.y
  const depth = depthOf(p.cell.y)
  const height = ground(vec2(EYE.xz + (AHEAD.xz + RIGHT.xz * (across / 1.5)) * depth), 0)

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
