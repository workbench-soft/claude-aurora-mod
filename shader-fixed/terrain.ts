// The standing camera: where it stands, how far it sees and the ray through each point. The land itself is the
// flight's (`ground` in `shader/terrain.ts`), with its lake, river and valley, so both views stand on one land.
import { normalize, size, vec2, vec3 } from 'claude-code/shader'

/** Where the camera stands, and how far the land is drawn. */
export const EYE = vec3(0, 1.7, 0)
/** The way it faces, north, and its right, as the flight's figures (`shader/cast.ts`) read them. */
export const AHEAD = vec3(0, 0, 1)
export const RIGHT = vec3(1, 0, 0)
export const FAR = 140

/** Where the two highest summits stand on the screen: x from the middle, y from the bottom, in screen heights. */
export const SUMMIT_LEFT = vec2(-0.368, 0.555)
export const SUMMIT_RIGHT = vec2(0.154, 0.535)

/** The ray through a screen point; the horizon sits low, leaving the sky for the aurora. */
export const view = (point: vec2) =>
  vec3(normalize(vec3((point.x - size.x * 0.5) / size.y, point.y / size.y - 0.5 + 0.21, 1.5)))

/** The land is drawn once this much wider than the window, so a turned camera still finds land at the edges. */
export const MARGIN = 1.5
/** And this much taller, for the same reason. */
export const MARGIN_Y = 1.1
/** The ray through a point of that wider drawing. */
export const bakedView = (point: vec2) => view(vec2(size * 0.5 + vec2(point - size * 0.5) * vec2(MARGIN, MARGIN_Y)))
