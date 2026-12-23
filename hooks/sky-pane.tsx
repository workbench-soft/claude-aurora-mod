// /sky: a pane with the terminal scene as a true pixel picture, swapped on a timer.
import type { CoreEngineInterface, Register, Timer } from 'claude-code'

import { picture } from './sky-picture'

const PANE = 'aurora-sky'
const TITLE = 'Sky'
const KEY = 'sky'
const ALT = 'Aurora over stars and a snowy ridge. This terminal shows no pictures.'
/** 6 frames a second: each is a whole picture, so fewer than the cells behind the chat. */
const PERIOD = 166

type Dollar = Pick<CoreEngineInterface, 'clock' | 'ui'>

let size = { columns: 0, rows: 0 }
let timer: Timer | null = null

const seconds = async ($: Dollar) => (await $.clock.now()) / 1000

function start($: Dollar) {
  if (timer !== null) return

  timer = $.clock.every(PERIOD, async () => {
    const { columns, rows } = size
    const done = await $.ui.blit({ requestId: PANE, key: KEY, source: picture(columns, rows, await seconds($)) })

    // The pane is closed or shows the alt: stop, and the next draw starts the timer again.
    if ('deny' in done && done.deny !== undefined) {
      timer?.cancel()
      timer = null
    }
  })
}

/** The /sky command, registered by register.tsx's session.start. */
export const SKY_COMMAND = { name: 'sky', description: 'Open the aurora scene in a pane, in true pixels' }

export function registerSkyPane(on: Parameters<Register>[0]) {
  on('command.run', { command: 'sky' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Sky pane opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Image } = $.ui.resolve(e)
    const columns = Math.max(1, Math.min(255, e.props.bodyColumns))
    const rows = Math.max(1, Math.min(255, (e.viewport?.rows ?? 24) - 4))
    size = { columns, rows }
    start($)

    return <Image key={KEY} columns={columns} rows={rows} alt={ALT} source={picture(columns, rows, await seconds($))} />
  })
}
