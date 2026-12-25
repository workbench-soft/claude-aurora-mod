// Which home is drawn when. The 2D view's camera stands still and looks along z, so it sorts them once, from the farthest to the nearest.
import { abs, buffer, floor, vec2, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { HOMES } from '../shader/roster'
import { homeAt } from './pines'

export const order: Buffer = buffer({ once: true, size: [HOMES, 1], float: 16, filter: 'nearest' }, p => {
  let found = 0
  for (let i = 0; i < HOMES; i += 1) {
    let before = 0
    let mine = 0
    for (let j = -1; j < HOMES; j += 1) {
      const n = j < 0 ? i : j
      // What a paddock or a pier holds is drawn over it.
      const far = vec4(homeAt(n + 22)).y + ((n > 28 && n < 30) || (n > 34 && n < 37) ? 0.25 : 0) + n * 0.0001
      mine = j < 0 ? far : mine
      before += far > mine ? 1 : 0
    }
    found = abs(before - floor(p.cell.x)) < 0.5 ? i + 22 : found
  }

  return vec4(found, 0, 0, 0)
})
/** The home drawn as number `k`. */
export const farthest = (k: number) => vec4(order.at(vec2(k, 0))).x
