// The colors of each kind in `bodies`: its dark, its own color and its pale. The sheet holds a tone between them.
import { clamp, mix, step, vec3 } from 'claude-code/shader'
import { oneOf } from './figure'

/** One of nine colors by the kind's `row`. */
const shelf = (row: number, a: vec3, b: vec3, c: vec3) => vec3(mix(mix(a, b, step(2.5, row)), c, step(5.5, row)))

/** The color at `tone` of kind `row`. `hue` picks a person's jacket or a boat's hull: 0 red, 1 blue, 2 yellow or white. */
export const dyed = (row: number, tone: number, hue: number) => {
  const dark = vec3(0.032, 0.025, 0.022)
  const paint = oneOf(hue, vec3(0.34, 0.04, 0.025), vec3(0.03, 0.1, 0.24), vec3(0.42, 0.28, 0.05))
  const main = shelf(row, oneOf(row, vec3(0.2, 0.14, 0.085), vec3(0.2158, 0.2, 0.175), vec3(0.15, 0.137, 0.12)), oneOf(row - 3, vec3(0.31, 0.11, 0.028), vec3(0.1, 0.055, 0.03), vec3(0.085, 0.052, 0.03)), oneOf(row - 6, paint, paint, vec3(0.17, 0.09, 0.045)))
  const pale = shelf(row, oneOf(row, vec3(0.42, 0.387, 0.34), vec3(0.42, 0.4, 0.36), vec3(0.36, 0.34, 0.3)), oneOf(row - 3, vec3(0.42, 0.37, 0.31), vec3(0.2, 0.14, 0.085), vec3(0.26, 0.15, 0.055)), oneOf(row - 6, vec3(0.42, 0.34, 0.27), vec3(0.6, 0.6, 0.55), vec3(0.68, 0.65, 0.58)))
  const t = clamp(tone, 0, 1)

  return vec3(mix(mix(dark, main, clamp(2 * t, 0, 1)), pale, clamp(2 * t - 1, 0, 1)))
}
