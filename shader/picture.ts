// Reads a figure's small picture from the sheet that `plates` drew, soft enough for the size it is seen at.
import { min, vec2, vec4 } from 'claude-code/shader'
import { cornerOf, DOTS, PLATE } from './plates'
import { SHEET, SHEET_FROM, SHEET_TALL } from './sheet'

/** The picture `frame` of `row` at `p` on the body, mixed with the picture `other` by `blend`, and softened over `soft`. */
export const plate = (p: vec2, row: number, frame: number, other: number, blend: number, soft: number) => {
  const at = vec2((p - cornerOf(row) - vec2(row > 5 && row < 7 ? 0.77 : 0, 0)) * DOTS)
  let sum = vec4(0)
  // Four reads round the spot. Between two pictures some of them read the one and the rest the other.
  for (let k = 0; k < 4; k += 1) {
    const q = vec2(at + vec2(k % 2 < 0.5 ? -1 : 1, k < 1.5 ? -1 : 1) * min(soft * DOTS * 0.35, 8))
    const inside = q.x > 0.5 && q.x < PLATE.x - 0.5 && q.y > 0.5 && q.y < PLATE.y - 0.5 ? 1 : 0
    const column = blend > k * 0.25 + 0.1 ? other : frame
    sum = vec4(sum + vec4(SHEET.sample(vec2((q.x + column * PLATE.x) / (8 * PLATE.x), (q.y + row * PLATE.y + SHEET_FROM) / SHEET_TALL), 0)) * inside * 0.25)
  }

  return sum
}
