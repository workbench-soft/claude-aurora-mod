// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import { SCENE } from './scene'

// Both last with the conversation, so a resumed chat keeps its view and skips the opening.
const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)
const isOpened = atom({ plugin: 'aurora', key: 'isOpened' } as const, false)
// Read once at session.start, before isOpened is written, and not kept: the camera stays put mid-chat.
const isReturning = atom({ plugin: 'aurora', key: 'isReturning' } as const, false)
const ALT = 'A starry night sky'

/** Called from session.start: notes whether this chat opened the backdrop before, then marks it opened. */
export async function openBackdrop($: StateDollar) {
  const returning = await read($, isOpened)
  await update($, isReturning, () => returning)
  await update($, isOpened, () => true, { lasts: 'transcript' })
}

export function registerBackdrop(on: Parameters<Register>[0]) {
  on('command.run', { command: 'flight' }, async $ => {
    await update($, isFlying, flying => !flying, { lasts: 'transcript' })

    return { text: (await read($, isFlying)) ? 'Backdrop: drone flight.' : 'Backdrop: sharp fixed view.' }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)
    // The live scene plays over the starry Svg, which shows alone where shaders don't play.
    const still = <Svg source={SCENE} alt={ALT} isInteractive />
    const values = { isReturning: (await read($, isReturning)) ? 1 : 0 }

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFlying)) ? (
      <Shader module="./sky.ts" values={values}>{still}</Shader>
    ) : (
      <Shader module="./fixed.ts" values={values}>{still}</Shader>
    )
  })
}
