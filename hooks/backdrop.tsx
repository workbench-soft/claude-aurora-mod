// The backdrop: the drone flight, or the sharper fixed view, picked by /flight.
import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { SCENE } from './scene'

const isFixedView = atom({ plugin: 'aurora', key: 'isFixedView' } as const, false)
const ALT = 'An aurora borealis over snowy mountains at night'

export function registerBackdrop(on: Parameters<Register>[0]) {
  on('command.run', { command: 'flight' }, async $ => {
    await update($, isFixedView, fixed => !fixed)

    return { text: (await read($, isFixedView)) ? 'Backdrop: sharp fixed view.' : 'Backdrop: drone flight.' }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)
    // The GPU scene plays over the SVG; the SVG shows alone where shaders don't
    // play. isInteractive keeps the SVG's own animation running there.
    const still = <Svg source={SCENE} alt={ALT} isInteractive />

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFixedView)) ? (
      <Shader key="fixed" module="./fixed.ts">{still}</Shader>
    ) : (
      <Shader key="flight" module="./sky.ts">{still}</Shader>
    )
  })
}
