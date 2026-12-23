import { expect, test } from 'claude-code/testing'

test('the band dropdown and the menu rows pick the backdrop view', async $ => {
  const band = await $.ui.mount({ plugin: 'aurora', surface: 'desktop', component: 'AbovePrompt', props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 4, bodyColumns: 80, scroll: { offset: 0, bodyRows: 40 }, view: {} } })

  expect((await band.find({ key: 'view' }))?.props.value).toBe('2d')
  await band.select({ key: 'view', value: 'parked' })
  expect((await band.find({ key: 'view' }))?.props.value).toBe('parked')
  await band.unmount()

  const menu = await $.ui.mount({ plugin: 'aurora', surface: 'desktop', component: 'ContextMenu', props: {} })

  expect(await menu.find({ key: 'aurora-view-parked' })).toBeUndefined()
  await menu.press({ key: 'aurora-view-flight' })
  expect(await menu.find({ key: 'aurora-view-flight' })).toBeUndefined()
  expect((await menu.find({ key: 'aurora-view-2d' }))?.text).toBe('Switch to 2D view')
  await menu.unmount()
})
