import { expect, test } from 'claude-code/testing'

test('the band button and the menu row switch the backdrop view', async $ => {
  const band = await $.ui.mount({ plugin: 'aurora', surface: 'desktop', component: 'AbovePrompt', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4, bodyColumns: 80, scroll: { offset: 0, bodyRows: 40 }, view: {} } })

  expect((await band.find({ key: 'view' }))?.text).toBe('Fly')
  await band.press({ key: 'view' })
  expect((await band.find({ key: 'view' }))?.text).toBe('2D view')
  await band.unmount()

  const menu = await $.ui.mount({ plugin: 'aurora', surface: 'desktop', component: 'ContextMenu', props: {} })

  expect((await menu.find({ key: 'aurora-view' }))?.text).toBe('Switch to 2D view')
  await menu.press({ key: 'aurora-view' })
  expect((await menu.find({ key: 'aurora-view' }))?.text).toBe('Switch to flight')
  await menu.unmount()
})
