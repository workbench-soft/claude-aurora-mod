// The backdrop in one of three views: the 2D view's own sharp scene, the flight's scene with the drone parked at home, or the drone flight.
// The band's View dropdown, the menu rows and /flight pick it.
import { atom, read, update } from 'claude-code'
import type { Register, StateDollar } from 'claude-code'

import { chat, registerChatScroll } from './scroll'
import { SCENE } from './scene'

// Both last with the conversation, so a resumed chat keeps its view and skips the opening.
const view = atom({ plugin: 'aurora', key: 'view' } as const, '' as View | '')
// The older value, read once so a chat that flew before opens on Flight.
const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)
const isOpened = atom({ plugin: 'aurora', key: 'isOpened' } as const, false)
// Read once at session.start, before isOpened is written, and not kept: the camera stays put mid-chat.
const isReturning = atom({ plugin: 'aurora', key: 'isReturning' } as const, false)
// The wheel over the band above the prompt: -1 far back, 0 home, 1 close. The app gives the backdrop itself no wheel.
const zoom = atom({ plugin: 'aurora', key: 'zoom' } as const, 0)
// `/day` starts the scene in mid-morning, with no wait through the night.
const isDay = atom({ plugin: 'aurora', key: 'isDay' } as const, false)
const ALT = 'A starry night sky'
/** How far one wheel tick moves the zoom. */
const TICK = 0.1

/** Called from session.start: notes whether this chat opened the backdrop before, then marks it opened. */
export async function openBackdrop($: StateDollar) {
  const returning = await read($, isOpened)
  await update($, isReturning, () => returning)
  await update($, isOpened, () => true, { lasts: 'transcript' })
}

export type View = '2d' | 'parked' | 'flight'
/** The three views in the order the dropdown lists them, with their names. */
export const VIEWS: readonly { value: View; label: string }[] = [
  { value: '2d', label: '2D' },
  { value: 'parked', label: 'Parked' },
  { value: 'flight', label: 'Flight' },
]

/** The backdrop's view now. */
export async function readView($: StateDollar): Promise<View> {
  const picked = await read($, view)

  return picked === '' ? ((await read($, isFlying)) ? 'flight' : '2d') : picked
}

/** Shows a view, for the dropdown and the menu rows. */
export async function pickView($: StateDollar, next: View) {
  await update($, view, () => next, { lasts: 'transcript' })
}

export function registerBackdrop(on: Parameters<Register>[0]) {
  // Scrolling the chat back takes the camera back with it, up to the farthest at the first message.
  registerChatScroll(on)

  on('command.run', { command: 'flight' }, async $ => {
    const next: View = (await readView($)) === 'flight' ? '2d' : 'flight'
    await pickView($, next)

    return { text: next === 'flight' ? 'Backdrop: drone flight.' : 'Backdrop: 2D view.' }
  })

  on('command.run', { command: 'day' }, async $ => {
    await update($, isDay, was => !was, { lasts: 'transcript' })

    return { text: (await read($, isDay)) ? 'Backdrop: starts in daylight.' : 'Backdrop: starts at dusk.' }
  })

  // A wheel up, toward the top, comes closer, and a wheel down goes farther, in both views.
  on('ui.scroll', { component: 'AbovePrompt' }, async ($, e, next) => {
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
    const shown = await readView($)
    const values = { isDay: (await read($, isDay)) ? 1 : 0, isParked: shown === 'flight' ? 0 : 1, isReturning: (await read($, isReturning)) ? 1 : 0, zoom: Math.max(-1, Math.min(1, (await read($, zoom)) - chat.back)) }

    // Parked and Flight draw ./sky.ts, the 2D view its own sharp scene, ./fixed.ts. Each module path stays a literal, so the engine finds both shaders.
    return shown !== '2d' ? (
      <Shader module="./sky.ts" values={values}>{still}</Shader>
    ) : (
      <Shader module="./fixed.ts" values={{ isDay: values.isDay, isReturning: values.isReturning, zoom: values.zoom }}>{still}</Shader>
    )
  })
}
