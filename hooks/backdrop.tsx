// The backdrop: the sharp fixed view, or the drone flight once /flight turns it on.
import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import { chat, probe, registerChatScroll } from './scroll'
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
  let lastZoom = 0
  // Scrolling the chat back takes the camera back with it, up to the farthest at the first message.
  registerChatScroll(on)

  on('command.run', { command: 'flight' }, async $ => {
    await update($, isFlying, flying => !flying, { lasts: 'transcript' })

    return { text: (await read($, isFlying)) ? 'Backdrop: drone flight.' : 'Backdrop: sharp fixed view.' }
  })

  // A wheel up, toward the top, comes closer, and a wheel down goes farther, in both views.
  on('ui.scroll', { component: 'AbovePrompt' }, async ($, e, next) => {
    probe.wheel += 1
    $.ui.log(`aurora debug: band wheel by ${e.by} from ${e.origin.kind}`)
    if (e.origin.kind === 'person') {
      const by = Math.max(-3, Math.min(3, e.by))
      await update($, zoom, z => Math.max(-1, Math.min(1, Math.round((z - by * TICK) * 100) / 100)), { lasts: 'transcript' })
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
    const values = { isReturning: (await read($, isReturning)) ? 1 : 0, zoom: Math.max(-1, Math.min(1, (await read($, zoom)) - chat.back)) }

    if (values.zoom !== lastZoom) {
      lastZoom = values.zoom
      $.ui.log(`aurora debug: backdrop on ${e.surface} draws zoom ${values.zoom}`)
    }

    // Each module path stays a literal, so the engine finds both shaders.
    return (await read($, isFlying)) ? (
      <Shader module="./sky.ts" values={values}>{still}</Shader>
    ) : (
      <Shader module="./fixed.ts" values={values}>{still}</Shader>
    )
  })
}
