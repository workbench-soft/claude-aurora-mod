// The colors of each kind in `bodies`: its dark, its own color and its pale. The sheet holds a tone between them.
import { clamp, mix, step, vec3 } from 'claude-code/shader'
import { oneOf } from './figure'

/** One of nine colors by the kind's `row`. */
const shelf = (row: number, a: vec3, b: vec3, c: vec3) => vec3(mix(mix(a, b, step(2.5, row)), c, step(5.5, row)))

/** The color at `tone` of kind `row`. `hue` picks a person's jacket or a boat's hull: 0 red, 1 blue, 2 yellow or white. */
export const dyed = (row: number, tone: number, hue: number) => {
  const dark = vec3(0.032, 0.025, 0.022)
  const paint = oneOf(hue, vec3(0.34, 0.04, 0.025), vec3(0.03, 0.1, 0.24), vec3(0.42, 0.28, 0.05))
  const main = shelf(row, oneOf(row, vec3(0.2, 0.14, 0.085), vec3(0.22, 0.2, 0.18), vec3(0.15, 0.14, 0.12)), oneOf(row - 3, vec3(0.31, 0.11, 0.028), vec3(0.1, 0.055, 0.03), vec3(0.085, 0.052, 0.03)), oneOf(row - 6, paint, paint, vec3(0.17, 0.09, 0.045)))
  // The pale parts of a coat, of the bear and the eagle, of a person and of a boat.
  const pale = vec3(row < 3.5 ? vec3(0.42, 0.38, 0.33) : row < 5.5 ? vec3(0.22, 0.14, 0.07) : row < 6.5 ? vec3(0.42, 0.34, 0.27) : vec3(0.64, 0.62, 0.56))
  // The horse's dun coat, and the tarred wood of the carved figures.
  if (row > 9) {
    const own = vec3(row > 10 ? vec3(0.11, 0.07, 0.04) : vec3(0.42, 0.3, 0.15))

    return vec3(mix(mix(vec3(0.045, 0.032, 0.022), own, clamp(2 * tone, 0, 1)), row > 10 ? vec3(0.25, 0.19, 0.13) : vec3(0.6, 0.53, 0.4), clamp(2 * tone - 1, 0, 1)))
  }
  const t = clamp(tone, 0, 1)

  return vec3(mix(mix(dark, main, clamp(2 * t, 0, 1)), pale, clamp(2 * t - 1, 0, 1)))
}
