// The way the sun throws a figure's shadow over the ground, for the cards (`placed`) and for what is drawn on them (`sketch`).
import { clamp, length, max, min, mix, size, smoothstep, vec2 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'

/** Over the ground, away from the sun. */
const AWAY = vec2(-SUN.x, -max(SUN.z, 0.12))
/** How dark the shadows are: none once the sun is down. */
export const CAST_SHADE = smoothstep(0, 0.06, ELEV) * 0.62
/** The way the shadows fall, as long as they are for a thing 1 high. At noon the sun stands behind the camera at home, and they fall toward it, short.
 * With the sun down only the dark at the foot is left, so they draw in: the smaller the cards, the more fit the draw's `cover`. */
export const THROWN = vec2((AWAY / length(AWAY)) * mix(0.3, clamp(length(vec2(SUN.xz)) / max(ELEV, 0.05), 0.9, min(1.5, size.x / size.y)), min(CAST_SHADE * 3, 1)))
