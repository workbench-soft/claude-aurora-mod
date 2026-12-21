// The camera turns: a slow look to one side and back, about two minutes there and back. It also leans
// toward the mouse (`drift`). The land and the pines are drawn once, a little wider than the window, lit
// into one layer each frame, and that layer slides. The sky and the far ranges slide half as far, so the
// land moves against them as near things do against far ones.
import { max, sin, size, vec2 } from 'claude-code/shader'
import { T } from './daylight'
import { LEAN } from './drift'
import { MARGIN } from './terrain'

/** How far the land has slid, in screen heights. */
export const PAN = 0.02 * sin(T * 0.05)
/** How far the sky and the far ranges have slid. */
export const PAN_FAR = PAN * 0.5
/** The lean in screen heights. Across it takes 0.9 of what the land's margin leaves after the turn. */
const LEAN_X = LEAN.x * max(0.9 * (((MARGIN - 1) * 0.48 * size.x) / size.y - 0.02), 0.003)
const LEAN_Y = LEAN.y * 0.008
/** The land's layer has no spare rows, so the picture sits this much lower and the lean moves inside it. */
const DROP = 0.009

/** Where the picture reads the land's layer: one smooth slide of the whole layer, free of crawl. */
export const landUV = (uv: vec2) =>
  vec2(0.5 + (uv.x - 0.5 + ((PAN + LEAN_X) * size.y) / size.x) / MARGIN, uv.y + DROP + LEAN_Y)
/** The point the veils are drawn for: they hang on the land, so they shift as far as it does. */
export const nearPoint = (point: vec2) => vec2(point + vec2(LEAN_X, DROP + LEAN_Y) * size.y)
/** The point the sky, the stars and the far ranges are drawn for: half the land's shift. */
export const farPoint = (point: vec2) => vec2(point + vec2(PAN_FAR + LEAN_X * 0.5, DROP + LEAN_Y * 0.5) * size.y)
