import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import { toggleFlight } from './backdrop'
import { EMPTY, base, duration } from './stats'

// Change the tag when Session's fields change, so an old stored value is declined.
const session = atom({ plugin: 'aurora', key: 'session' } as const, EMPTY, { shape: 'session-1' })
const isFlying = atom({ plugin: 'aurora', key: 'isFlying' } as const, false)
const isBandHidden = atom({ plugin: 'aurora', key: 'isBandHidden' } as const, false)

const PANE = 'aurora-dashboard'
const TITLE = 'Session'

export function registerViews(on: Parameters<Register>[0]) {
  on('command.run', { command: 'aurora' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })

    return { text: 'Session dashboard opened.' }
  })

  on('command.run', { command: 'band' }, async $ => {
    await update($, isBandHidden, hidden => !hidden)

    return { text: (await read($, isBandHidden)) ? 'Band hidden.' : 'Band shown.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const s = await read($, session)

    if (e.props.hasSurvey || (await read($, isBandHidden))) {
      return next(e)
    }

    const { Box, Button, Text } = $.ui.resolve(e)
    const t = s.last
    // The button names the view it goes to.
    const view = <Button key="view" label={(await read($, isFlying)) ? '2D view' : 'Fly'} onPress={() => toggleFlight($)} />

    if (t === null) return <Box flexDirection="row">{view}</Box>

    return (
      <Box flexDirection="row" gap={1}>
        <Text color="text-accent">◆</Text>
        <Text dimColor>
          Last turn {duration(t.seconds)} · {t.tools} tools · {t.files} files
        </Text>
        {t.errors > 0 && <Text color="text-danger">· {t.errors} failed</Text>}
        <Button key="open" label="Dashboard" onPress={() => $.ui.open({ id: PANE, title: TITLE })} />
        {view}
        <Button key="hide" label="Hide" onPress={() => update($, isBandHidden, () => true)} />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const s = await read($, session)
    const now = await $.clock.now()
    const minutes = s.startedAt === null ? 0 : Math.round((now - s.startedAt) / 60000)
    const tools = Object.entries(s.byTool).sort((a, b) => b[1] - a[1]).slice(0, 8)
    const top = tools[0]?.[1] ?? 1
    const total = tools.reduce((sum, [, n]) => sum + n, 0)
    const room = Math.max(4, (e.viewport?.rows ?? 40) - 26)

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="row" gap={2}>
          <Text weight="semibold">{s.turns} turns</Text>
          <Text weight="semibold">{total} tool calls</Text>
          <Text weight="semibold">{s.files.length} files</Text>
          <Text color={s.errors > 0 ? 'text-danger' : 'text-success'}>{s.errors} failed</Text>
          <Text dimColor>{minutes} min</Text>
        </Box>

        <Text size="footnote" dimColor>TOOLS</Text>
        {tools.length === 0 && <Text dimColor>No tool calls yet.</Text>}
        {tools.map(([tool, n]) => (
          <Text key={tool}>
            <Text color="text-accent">{'█'.repeat(Math.max(1, Math.round((n / top) * 16)))}</Text> {n} {tool}
          </Text>
        ))}

        <Text size="footnote" dimColor>FILES CHANGED</Text>
        {s.files.length === 0 && <Text dimColor>None yet.</Text>}
        {s.files.slice(-10).map(file => (
          <Text key={file} mono>{base(file)}</Text>
        ))}

        <Text size="footnote" dimColor>RECENT</Text>
        {s.recent.slice(-room).reverse().map(call => (
          <Text key={call.id}>
            <Text color={call.isError ? 'text-danger' : call.isDone ? 'text-success' : 'text-warning'}>
              {call.isError ? '✕' : call.isDone ? '✓' : '…'}
            </Text>{' '}
            <Text weight="medium">{call.tool}</Text> <Text dimColor>{call.label}</Text>
          </Text>
        ))}
      </Box>
    )
  })
}
