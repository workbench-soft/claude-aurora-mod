// A row in the desktop right-click menu that switches the backdrop view, where no link, selection or code is under the pointer.
import { atom, read } from 'claude-code'
import type { Register } from 'claude-code'

import { toggleFlight } from './backdrop'

const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)

export function registerViewSwitch(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'ContextMenu' }, async ($, e, next) => {
    if (e.props.link !== undefined || e.props.selection !== undefined || e.props.code !== undefined) {
      return next(e)
    }

    const { Button } = $.ui.resolve(e)
    const label = (await read($, isFlying)) ? 'Switch to 2D view' : 'Switch to flight'

    return <Button key="aurora-view" label={label} onPress={() => toggleFlight($)} />
  })
}
