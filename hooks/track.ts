// Counts each turn's tool calls, files and failures into the session the band and pane read.
import { atom, update } from 'claude-code'
import type { Register } from 'claude-code'

import { EMPTY, describe, writtenFile } from './stats'

// Change the tag when Session's fields change, so an old stored value is declined.
const session = atom({ plugin: 'aurora', key: 'session' } as const, EMPTY, { shape: 'session-1' })

export const registerTracking = (on: Parameters<Register>[0]) => {
  let turnStart = 0
  let turnTools = 0
  let turnErrors = 0
  const turnFiles = new Set<string>()

  on('prompt.submit', async ($, e, next) => {
    turnStart = await $.clock.now().catch(() => 0)
    turnTools = 0
    turnErrors = 0
    turnFiles.clear()

    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    const id = e.tool_use_id ?? `${e.tool}-${turnTools}`
    const file = writtenFile(e)
    turnTools += 1
    await update($, session, s => ({
      ...s,
      byTool: { ...s.byTool, [e.tool]: (s.byTool[e.tool] ?? 0) + 1 },
      recent: [...s.recent, { id, tool: e.tool, label: describe(e), isDone: false, isError: false }].slice(-40),
    })).catch(() => undefined)

    const ran = await next(e)
    const isError = ran.deny !== undefined || ran.isError === true

    if (isError) {
      turnErrors += 1
    }

    if (file !== undefined && !isError) {
      turnFiles.add(file)
    }

    await update($, session, s => ({
      ...s,
      errors: s.errors + (isError ? 1 : 0),
      files: file === undefined || isError || s.files.includes(file) ? s.files : [...s.files, file],
      recent: s.recent.map(c => (c.id === id ? { ...c, isDone: true, isError } : c)),
    })).catch(() => undefined)

    return ran
  })

  on('turn.complete', async ($, e, next) => {
    if (turnStart > 0) {
      const seconds = Math.round(((await $.clock.now()) - turnStart) / 1000)
      const last = { seconds, tools: turnTools, files: turnFiles.size, errors: turnErrors }
      await update($, session, s => ({ ...s, turns: s.turns + 1, last }))
    }

    return next(e)
  })

}
