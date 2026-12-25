export type Call = { id: string; tool: string; label: string; isDone: boolean; isError: boolean }

export type Turn = { seconds: number; tools: number; files: number; errors: number }

export type Session = {
  startedAt: number | null
  turns: number
  byTool: Record<string, number>
  files: string[]
  errors: number
  recent: Call[]
  last: Turn | null
}

declare module 'claude-code' {
  interface PluginState {
    aurora: { session: Shaped<Session>; isBandHidden: boolean; isDay: boolean; isFlying: boolean; view: '' | '2d' | 'parked' | 'flight'; isOpened: boolean; isReturning: boolean; zoom: number }
  }
}
