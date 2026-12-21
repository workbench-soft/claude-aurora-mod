// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { SCENE, SKY_FIRST } from './scene'

const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)
const ALT = 'An aurora borealis over snowy mountains at night'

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
    // The GPU scene plays over the SVG; the SVG shows alone where shaders don't
    // play. isInteractive keeps the SVG's own animation running there.
    // The flight starts on the sky and tilts down, so its SVG holds the land back at first.
    const still = (source: string) => <Svg source={source} alt={ALT} isInteractive />

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFlying)) ? (
      <Shader module="./sky.ts">{still(SKY_FIRST)}</Shader>
    ) : (
      <Shader module="./fixed.ts">{still(SCENE)}</Shader>
    )
  })
}
