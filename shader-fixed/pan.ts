// The camera turns: a slow look to one side and back, about two minutes there and back. It also leans
// toward the mouse (`drift`). The land and the pines are drawn once, a little wider than the window, lit
// into one layer each frame, and that layer slides. The sky and the far ranges slide half as far, so the
// land moves against them as near things do against far ones. The wheel over the band brings the land up to 1.35 times closer or 0.8 times as far, the sky half as much (`ZOOM`). At the start every layer sits `DIP` lower: the camera tilts down from the sky.
import { max, sin, size, vec2 } from 'claude-code/shader'
import { T } from './daylight'
import { DIP, LEAN, ZOOM } from './drift'
import { MARGIN, MARGIN_Y } from './terrain'

/** How far the land has slid, in screen heights. */
export const PAN = 0.02 * sin(T * 0.05)
/** How far the sky and the far ranges have slid. */
export const PAN_FAR = PAN * 0.5
/** How much the land and the sky are enlarged: up to 1.35 close, 0.8 far, the sky half as much. */
const LAND_ZOOM = 1 + ZOOM * (ZOOM > 0 ? 0.35 : 0.2)
const SKY_ZOOM = 1 + ZOOM * (ZOOM > 0 ? 0.175 : 0.1)
/** Far, the land shrinks toward the window's bottom, so its baked edge stays under the window; close, it grows about the middle. */
const ANCHOR = ZOOM > 0 ? 0.5 : 0
/** The lean in screen heights: 0.97 of the room the land's layer has, across after the slow turn takes its part. Far, the shrunk land leaves less. */
const LEAN_X = LEAN.x * max(0.97 * (((MARGIN - max(1, 1 / LAND_ZOOM)) * 0.5 * size.x) / size.y - 0.02), 0.003)
const LEAN_Y = LEAN.y * 0.97 * 0.5 * (MARGIN_Y - 1)

/** A point moved toward the window's anchor, so what it reads shows `by` times larger. */
const enlarged = (point: vec2, by: number) => {
  const at = vec2(size.x * 0.5, size.y * ANCHOR)

  return vec2(at + vec2(point - at) / by)
}

/** Where the picture reads the land's layer: one smooth slide of the whole layer, free of crawl. */
export const landUV = (uv: vec2) =>
  vec2(0.5 + ((uv.x - 0.5) / LAND_ZOOM + ((PAN + LEAN_X) * size.y) / size.x) / MARGIN, 0.5 + ((uv.y - ANCHOR) / LAND_ZOOM + ANCHOR - 0.5 + LEAN_Y + DIP) / MARGIN_Y)
/** The point the veils are drawn for: they hang on the land, so they shift as far as it does. */
export const nearPoint = (point: vec2) => vec2(enlarged(point, LAND_ZOOM) + vec2(LEAN_X, LEAN_Y + DIP) * size.y)
/** The point the sky, the stars and the far ranges are drawn for: half the land's shift. */
export const farPoint = (point: vec2) => vec2(enlarged(point, SKY_ZOOM) + vec2(PAN_FAR + LEAN_X * 0.5, LEAN_Y * 0.5 + DIP) * size.y)
