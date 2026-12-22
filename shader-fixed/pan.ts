// The camera turns: a drag turns it all the way round (`TURN` in `drift`), and it also makes a slow look to one side and
// back, about two minutes there and back, and leans toward the mouse. The land and the pines are drawn once all the way
// round (`bakedView`), lit into one layer each frame, and the picture reads that layer at the angle each pixel looks along.
// The sky turns with the same heading, and the clouds and the far ranges slide by it, as far as the land at the middle.
// The wheel over the band brings the land up to 1.35 times closer or 0.8 times as far, the sky half as much (`ZOOM`).
// At the start every layer sits `DIP` lower: the camera tilts down from the sky.
import { atan, floor, length, PI, sin, size, vec2 } from 'claude-code/shader'
import { T } from './daylight'
import { DIP, LEAN, TURN, ZOOM } from './drift'
import { bakedAt } from './terrain'

/** The slow look, in screen heights. */
export const PAN = 0.02 * sin(T * 0.05)
/** How much the land and the sky are enlarged: up to 1.35 close, 0.8 far, the sky half as much. */
const LAND_ZOOM = 1 + ZOOM * (ZOOM > 0 ? 0.35 : 0.2)
const SKY_ZOOM = 1 + ZOOM * (ZOOM > 0 ? 0.175 : 0.1)
/** Far, the land shrinks toward the window's bottom, where the land under it ends; close, it grows about the middle. */
const ANCHOR = ZOOM > 0 ? 0.5 : 0
/** The lean in screen heights. */
const LEAN_X = LEAN.x * 0.3
const LEAN_Y = LEAN.y * 0.97 * 0.5 * 0.1
/** Where the camera faces, in radians from north: the turn, the slow look and the lean. A screen height at the middle is 1/1.5 of a radian. */
export const HEADING = TURN + (PAN + LEAN_X) / 1.5
/** The heading as screen heights: how far the clouds and the far ranges slide. */
export const SHIFT = HEADING * 1.5
/** A place across the sky in screen heights, brought into the one turn round the middle, so what stands with the land comes back after a full turn. */
export const around = (x: number) => x - 3 * PI * floor((x + 1.5 * PI) / (3 * PI))

/** A point moved toward the window's anchor, so what it reads shows `by` times larger. */
const enlarged = (point: vec2, by: number) => {
  const at = vec2(size.x * 0.5, size.y * ANCHOR)

  return vec2(at + vec2(point - at) / by)
}

/** Where the picture reads the land's layer: the angle this pixel looks along and its rise, through the window's own lens. */
export const landUV = (uv: vec2) => {
  const at = vec2(enlarged(vec2(uv * size), LAND_ZOOM) / size.y)
  const dx = at.x - (size.x / size.y) * 0.5

  return vec2(bakedAt(HEADING + atan(dx, 1.5), (at.y + LEAN_Y + DIP - 0.29) / length(vec2(dx, 1.5))))
}
/** The point the veils are drawn for: they hang on the land, so they rise and sink with it. */
export const nearPoint = (point: vec2) => vec2(enlarged(point, LAND_ZOOM) + vec2(0, LEAN_Y + DIP) * size.y)
/** The point the sky, the stars and the far ranges are drawn for. */
export const farPoint = (point: vec2) => vec2(enlarged(point, SKY_ZOOM) + vec2(0, LEAN_Y * 0.5 + DIP) * size.y)
