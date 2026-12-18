// The camera turns: a slow look to one side and back, about two minutes there and back.
// The land and the pines are drawn once, a little wider than the window, lit into one layer
// each frame, and that layer slides. The sky and the far ranges slide half as far, so the
// land moves against them as near things do against far ones.
import { sin } from 'claude-code/shader'
import { T } from './daylight'

/** How far the land has slid, in screen heights. */
export const PAN = 0.02 * sin(T * 0.05)
/** How far the sky and the far ranges have slid. */
export const PAN_FAR = PAN * 0.5
