// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)

export function registerBackdrop(on: Parameters<Register>[0]) {
  on('command.run', { command: 'flight' }, async $ => {
    await update($, isFlying, flying => !flying)

    return { text: (await read($, isFlying)) ? 'Backdrop: drone flight.' : 'Backdrop: sharp fixed view.' }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader } = $.ui.resolve(e)

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFlying)) ? (
      <Shader module="./sky.ts" />
    ) : (
      <Shader module="./fixed.ts" />
    )
  })
}
