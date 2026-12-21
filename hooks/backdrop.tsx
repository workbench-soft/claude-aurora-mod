// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { stars } from './night-svg'

const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)

const STAR_FIELD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 620" preserveAspectRatio="xMidYMid slice">
<style>
.sky { fill: #0d1020; } .star { fill: #eef0fb; opacity: 0.65; }
@media (prefers-color-scheme: light) {
  .sky { fill: #e9edf7; } .star { fill: #3e4263; opacity: 0.4; }
}
</style>
<rect class="sky" width="1600" height="620"/>
${stars}
</svg>`

export function registerBackdrop(on: Parameters<Register>[0]) {
  on('command.run', { command: 'flight' }, async $ => {
    await update($, isFlying, flying => !flying)

    return { text: (await read($, isFlying)) ? 'Backdrop: drone flight.' : 'Backdrop: sharp fixed view.' }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)
    const sky = <Svg source={STAR_FIELD} alt="" />

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFlying)) ? (
      <Shader module="./sky.ts">{sky}</Shader>
    ) : (
      <Shader module="./fixed.ts">{sky}</Shader>
    )
  })
}
