import { expect, test } from 'claude-code/testing'

import { paragraphs } from '../hooks/terminal-cards'

const reply = { text: 'Words and the spaces between them.', isFirstOfReply: true }

test('a reply sits on the fill in the fullscreen terminal, and as drawn elsewhere', async $ => {
  const full = await $.ui.mount({ plugin: 'aurora', surface: 'terminal', component: 'AssistantMessage', props: reply, viewport: { columns: 120, rows: 40, isFullscreen: true } })
  expect(await full.find({ key: 'aurora-card' })).toBeDefined()
  await full.unmount()

  const main = await $.ui.mount({ plugin: 'aurora', surface: 'terminal', component: 'AssistantMessage', props: reply, viewport: { columns: 120, rows: 40, isFullscreen: false } })
  expect(await main.find({ key: 'aurora-card' })).toBeUndefined()
  await main.unmount()
})

test('a reply of 2 paragraphs gets a fill for each, and a code fence stays whole', async $ => {
  const props = { text: 'First paragraph.\n\nSecond one.', isFirstOfReply: true }
  const m = await $.ui.mount({ plugin: 'aurora', surface: 'terminal', component: 'AssistantMessage', props, viewport: { columns: 120, rows: 40, isFullscreen: true } })
  expect(await m.find({ key: 'aurora-card-0' })).toBeDefined()
  expect(await m.find({ key: 'aurora-card-1' })).toBeDefined()
  await m.unmount()

  expect(paragraphs('a\n\n```\nx\n\ny\n```\n\nb')).toEqual(['a', '```\nx\n\ny\n```', 'b'])
})
