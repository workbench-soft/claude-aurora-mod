// The terminal's scene behind the chat, in its fullscreen layout: an Underlay Raster repainted on a timer.
import type { CoreEngineInterface, Register, Timer } from 'claude-code'

import { frame } from './terminal-scene'

const SITE = 'site:underlay'
const KEY = 'aurora-sky'
/** 8 frames a second keeps the curtains smooth for little work. */
const PERIOD = 125

type Dollar = Pick<CoreEngineInterface, 'clock' | 'ui'>

let size = { columns: 0, rows: 0 }
let timer: Timer | null = null

/** When the scene first drew, so the day starts at dusk, as the desktop's does. */
let born: number | null = null

async function seconds($: Dollar) {
  const now = (await $.clock.now()) / 1000
  born ??= now
  return now - born
}

function start($: Dollar) {
  if (timer !== null) return

  timer = $.clock.every(PERIOD, async () => {
    const { columns, rows } = size
    const done = await $.ui.blit({ requestId: SITE, key: KEY, columns, rows, cells: frame(columns, rows, await seconds($)) })

    // The layer is gone or resized: stop, and the next draw starts the timer again.
    if ('deny' in done && done.deny !== undefined) {
      timer?.cancel()
      timer = null
    }
  })
}

export function registerTerminal(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.plugin !== 'aurora' || e.surface !== 'terminal') return next(e)

    const { Raster } = $.ui.resolve(e)
    const columns = Math.min(512, e.props.columns)
    const rows = Math.min(256, e.props.rows)
    size = { columns, rows }
    start($)

    return <Raster key={KEY} columns={columns} rows={rows} cells={frame(columns, rows, await seconds($))} />
  })
}
