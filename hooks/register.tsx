import { atom, update } from 'claude-code'
import type { Register } from 'claude-code'

import { openBackdrop, registerBackdrop } from './backdrop'
import { BACKDROP, STYLE, problems, theme } from './look'
import { EMPTY } from './stats'
import { registerViewSwitch } from './switch'
import { registerTerminal } from './terminal'
import { registerTerminalCards } from './terminal-cards'
import { registerTracking } from './track'
import { registerViews } from './views'

// Change the tag when Session's fields change, so an old stored value is declined.
const session = atom({ plugin: 'aurora', key: 'session' } as const, EMPTY, { shape: 'session-1' })

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.log(unpainted)
    }

    try {
      await $.theme.set({ colors: theme, backdrop: BACKDROP, style: STYLE })
    } catch (error) {
      $.ui.log(`aurora: style refused, look set without it: ${String(error)}`)
      await $.theme.set({ colors: theme, backdrop: BACKDROP })
    }

    await $.command.register({ name: 'aurora', description: 'Open the session dashboard pane' })
    await $.command.register({ name: 'flight', description: 'Turn the drone flight backdrop on or off' })
    await $.command.register({ name: 'day', description: 'Start the backdrop in daylight, or back at dusk' })
    await $.command.register({ name: 'band', description: 'Show or hide the last turn band' })

    await openBackdrop($)

    const now = await $.clock.now()
    await update($, session, s => (s.startedAt === null ? { ...s, startedAt: now } : s))

    return next(e)
  })

  registerBackdrop(on)
  registerTracking(on)
  registerViews(on)
  registerViewSwitch(on)
  registerTerminal(on)
  registerTerminalCards(on)
}
