import type { ToolCallInput } from 'claude-code'

import type { Session } from '../types'

export const EMPTY: Session = { startedAt: null, turns: 0, byTool: {}, files: [], errors: 0, recent: [], last: null }

const base = (path: string) => path.split('/').pop() ?? path
const cut = (text: string, size = 48) => (text.length > size ? `${text.slice(0, size - 1)}…` : text)

/** The file a call writes, when it writes one. */
export function writtenFile(e: ToolCallInput): string | undefined {
  if (e.tool === 'Edit' || e.tool === 'Write' || e.tool === 'NotebookEdit') {
    return 'file_path' in e ? String(e.file_path) : 'notebook_path' in e ? String(e.notebook_path) : undefined
  }

  return undefined
}

/** A short line that says what a call does. */
export function describe(e: ToolCallInput): string {
  const args = e as unknown as Record<string, unknown>
  const pick = (key: string) => (typeof args[key] === 'string' ? (args[key] as string) : undefined)
  const path = pick('file_path') ?? pick('notebook_path') ?? pick('path')

  if (path !== undefined) {
    return base(path)
  }

  return cut(pick('description') ?? pick('command') ?? pick('pattern') ?? pick('query') ?? pick('url') ?? '')
}

export function duration(seconds: number): string {
  return seconds < 60 ? `${seconds}s` : `${Math.floor(seconds / 60)}m ${seconds % 60}s`
}

export { base }
