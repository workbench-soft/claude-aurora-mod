// The colors of each kind in `bodies`: its dark, its own color and its pale. The sheet holds a tone between them.
import { clamp, mix, vec3 } from 'claude-code/shader'
import { LIME, oneOf, STONE, WOOD } from './figure'

/** `hue` picks a jacket or a hull. On the carved row 0 is wood, 1 stone and 2 wood with a linen sail. */
export const dyed = (row: number, tone: number, hue: number) => {
  const paint = oneOf(hue, vec3(0.34, 0.04, 0.025), vec3(0.03, 0.1, 0.24), vec3(0.42, 0.28, 0.05))
  const main = vec3(row < 3 ? oneOf(row, vec3(0.2, 0.14, 0.085), vec3(0.22, 0.2, 0.18), vec3(0.15, 0.14, 0.12))
    : row < 6 ? oneOf(row - 3, vec3(0.31, 0.11, 0.028), vec3(0.1, 0.055, 0.03), vec3(0.085, 0.052, 0.03))
    : row < 8 ? paint : row < 10 ? vec3(0.17, 0.09, 0.045) : row < 11 ? vec3(0.42, 0.3, 0.15) : hue === 1 ? STONE : WOOD)
  const pale = vec3(row < 4 ? vec3(0.42, 0.38, 0.33) : row < 6 ? vec3(0.22, 0.14, 0.07) : row < 7 ? vec3(0.42, 0.34, 0.27)
    : row < 10 ? vec3(0.64, 0.62, 0.56) : row < 11 ? vec3(0.6, 0.53, 0.4) : hue > 1 ? LIME : vec3(0.25, 0.19, 0.13) * (1 + hue))
  const dark = vec3(row < 10 ? vec3(0.032, 0.025, 0.022) : vec3(0.045, 0.032, 0.022))

  // A raven is an eagle with all of it dark.
  return vec3(mix(mix(dark, main, clamp(2 * tone, 0, 1)), pale, clamp(2 * tone - 1, 0, 1)) * (row === 5 ? 1 - 0.8 * hue : 1))
}
