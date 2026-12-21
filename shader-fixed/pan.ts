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
/** The picture shows the middle of the land's layer this much enlarged, so the layer has room to slide each way. */
const ZOOM = 1.1
/** The lean in screen heights: 0.95 of the room the layer has, across after the slow turn takes its part. */
const LEAN_X = LEAN.x * max(0.95 * (((MARGIN - 1 / ZOOM) * 0.49 * size.x) / size.y - 0.02), 0.003)
const LEAN_Y = LEAN.y * 0.95 * 0.5 * (1 - 1 / ZOOM)
/** A screen point as the enlarged picture sees it, before any slide. */
const zoomed = (point: vec2) => vec2(size * 0.5 + vec2(point - size * 0.5) / ZOOM)

/** Where the picture reads the land's layer: one smooth slide of the whole layer, free of crawl. */
export const landUV = (uv: vec2) =>
  vec2(0.5 + ((uv.x - 0.5) / ZOOM + ((PAN + LEAN_X) * size.y) / size.x) / MARGIN, 0.5 + (uv.y - 0.5) / ZOOM + LEAN_Y)
/** The point the veils are drawn for: they hang on the land, so they shift as far as it does. */
export const nearPoint = (point: vec2) => vec2(zoomed(point) + vec2(LEAN_X, LEAN_Y) * size.y)
/** The point the sky, the stars and the far ranges are drawn for: half the land's shift. */
export const farPoint = (point: vec2) => vec2(zoomed(point) + vec2(PAN_FAR + LEAN_X * 0.5, LEAN_Y * 0.5) * size.y)
