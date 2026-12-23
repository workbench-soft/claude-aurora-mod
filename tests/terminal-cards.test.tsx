import { expect, test } from 'claude-code/testing'

const reply = { text: 'Words and the spaces between them.', isFirstOfReply: true }

test('a reply sits on the fill in the fullscreen terminal, and as drawn elsewhere', async $ => {
  const full = await $.ui.mount({ plugin: 'aurora', surface: 'terminal', component: 'AssistantMessage', props: reply, viewport: { columns: 120, rows: 40, isFullscreen: true } })
  expect(await full.find({ key: 'aurora-card' })).toBeDefined()
  await full.unmount()

  const main = await $.ui.mount({ plugin: 'aurora', surface: 'terminal', component: 'AssistantMessage', props: reply, viewport: { columns: 120, rows: 40, isFullscreen: false } })
  expect(await main.find({ key: 'aurora-card' })).toBeUndefined()
  await main.unmount()
})
