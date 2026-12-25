// The way the sun throws a figure's shadow over the ground, for the cards (`placed`) and for what is drawn on them (`sketch`).
import { clamp, length, max, smoothstep, vec2 } from 'claude-code/shader'
import { ELEV, SUN } from './daylight'

/** The way the shadows fall, as long as they are for a thing 1 high. At noon the sun stands behind the camera at home, and they fall toward it, short. */
const AWAY = vec2(-SUN.x, -max(SUN.z, 0.12))
export const THROWN = vec2((AWAY / length(AWAY)) * clamp(length(vec2(SUN.xz)) / max(ELEV, 0.05), 0.9, 1.9))
/** How dark the shadows are: none once the sun is down. */
export const CAST_SHADE = smoothstep(0, 0.06, ELEV) * 0.62
