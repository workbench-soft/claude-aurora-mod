// Rows in the desktop right-click menu that switch the backdrop to each other view, where no link, selection or code is under the pointer.
import type { Register } from 'claude-code'

import { pickView, readView, VIEWS } from './backdrop'

export function registerViewSwitch(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'ContextMenu' }, async ($, e, next) => {
    if (e.props.link !== undefined || e.props.selection !== undefined || e.props.code !== undefined) {
      return next(e)
    }

    const { Box, Button } = $.ui.resolve(e)
    const shown = await readView($)

    return (
      <Box flexDirection="column">
        {VIEWS.filter(v => v.value !== shown).map(v => (
          <Button key={`aurora-view-${v.value}`} label={`Switch to ${v.label} view`} onPress={() => pickView($, v.value)} />
        ))}
      </Box>
    )
  })
}
