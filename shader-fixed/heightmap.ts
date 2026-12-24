// The land's heights, drawn once into a map laid out as the camera sees: across by the angle from north, all the way round,
// in depth by the log of the distance on the ground. Every ray of the view runs straight up one column of it, so each
// column also keeps the highest the land has stood, on screen, up to each depth. A ray then
// finds where it meets the land in a few reads, where a march would take a hundred steps.
// That makes the one-time drawing cheap enough for the app to do at the screen's full sharpness.
//   heights: x height, y how high it stands on screen (its rise over its depth)
//   skyline: x the highest y in its column from the camera out to that depth
import { atan, buffer, cos, exp, length, log, max, PI, sin, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { EYE, ground } from './terrain'

/** The map's nearest distance, and the log of farthest over nearest. */
export const NEAREST = 0.5
export const DEPTHS = 4.5

export const heights: Buffer = buffer({ once: true, size: [2048, 512], filter: 'linear', float: 16 }, p => {
  const z = NEAREST * exp(p.uv.y * DEPTHS)
  const angle = (p.uv.x - 0.5) * 2 * PI
  const h = ground(vec2(vec2(sin(angle), cos(angle)) * z), 0)

  return vec4(h, (h - EYE.y) / z, 0, 1)
})

/** The highest y of sixteen texels down a column, `stride` apart. Three rounds of it reach the whole column. */
export const reachNear: Buffer = buffer({ once: true, size: [2048, 512], filter: 'linear', float: 16 }, p => {
  let top = -100
  for (let j = 0; j < 16; j += 1) {
    top = max(top, vec4(heights.at(vec2(p.cell.x, p.cell.y - j))).y)
  }

  return vec4(top, 0, 0, 1)
})
export const reachMid: Buffer = buffer({ once: true, size: [2048, 512], filter: 'linear', float: 16 }, p => {
  let top = -100
  for (let j = 0; j < 16; j += 1) {
    top = max(top, vec4(reachNear.at(vec2(p.cell.x, p.cell.y - 16 * j))).x)
  }

  return vec4(top, 0, 0, 1)
})
export const skyline: Buffer = buffer({ once: true, size: [2048, 512], filter: 'linear', float: 16 }, p => {
  let top = -100
  for (let j = 0; j < 2; j += 1) {
    top = max(top, vec4(reachMid.at(vec2(p.cell.x, p.cell.y - 256 * j))).x)
  }

  return vec4(top, 0, 0, 1)
})

/** The land's height at a point, read from the map. */
export const heightAt = (xz: vec2) => {
  const z = max(length(xz), NEAREST)
  const uv = vec2(0.5 + atan(xz.x, xz.y) / (2 * PI), log(z / NEAREST) / DEPTHS)

  return uv.y < 1 ? vec4(heights.sample(uv)).x : -4
}
