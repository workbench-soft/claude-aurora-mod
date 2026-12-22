// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import { SCENE } from './scene'

// Both last with the conversation, so a resumed chat keeps its view and skips the opening.
const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)
const isOpened = atom({ plugin: 'aurora', key: 'isOpened' } as const, false)
// Read once at session.start, before isOpened is written, and not kept: the camera stays put mid-chat.
const isReturning = atom({ plugin: 'aurora', key: 'isReturning' } as const, false)
// The wheel over the band above the prompt: -1 far back, 0 home, 1 close. The app gives the backdrop itself no wheel.
const zoom = atom({ plugin: 'aurora', key: 'zoom' } as const, 0)
const ALT = 'A starry night sky'
/** How far one wheel tick moves the zoom. */
const TICK = 0.1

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

  // A wheel up, toward the top, comes closer. The fixed view's land has no room past the window, so it stops at home.
  on('ui.scroll', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.origin.kind === 'person' && e.pointer !== undefined) {
      const low = (await read($, isFlying)) ? -1 : 0
      const by = Math.max(-3, Math.min(3, e.by))
      await update($, zoom, z => Math.max(low, Math.min(1, Math.round((z - by * TICK) * 100) / 100)), { lasts: 'transcript' })
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Shader, Svg } = $.ui.resolve(e)
    // The live scene plays over the starry Svg, which shows alone where shaders don't play.
    const still = <Svg source={SCENE} alt={ALT} isInteractive />
    const flying = await read($, isFlying)
    const values = { isReturning: (await read($, isReturning)) ? 1 : 0, zoom: Math.max(flying ? -1 : 0, await read($, zoom)) }

    // Each module path stays a literal, so the engine finds both shaders.
    return flying ? (
      <Shader module="./sky.ts" values={values}>{still}</Shader>
    ) : (
      <Shader module="./fixed.ts" values={values}>{still}</Shader>
    )
  })
}
