import type { ThemeMessageRule, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Cool dawn by day, aurora night by night: grays tinted toward indigo.
export const { theme, problems } = makeColors({
  label: 'Aurora',
  roles: { accent: '#5b5bd6', danger: '#d1414f', success: '#2e9e7a', warning: '#c27c0e', pro: '#a04fc2' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e9edf7',
        'surface-1': '#f2f4fb',
        'surface-2': '#f8f9fd',
        'text-primary': '#1b1d33',
        'text-secondary': '#3e4263',
        'text-muted': '#5a5f80',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d1020',
        'surface-1': '#151a2e',
        'surface-2': '#1b2138',
        'surface-3': '#202741',
        'text-primary': '#eef0fb',
        'text-secondary': '#c6cae6',
        'text-muted': '#a3a8cc',
      },
    },
  },
  codeTheme: { dark: 'nord' },
})

const card: ThemeMessageRule = {
  radius: 16,
  paddingX: 16,
  paddingY: 12,
  shadow: { y: 4, blur: 18, color: '#0b0f2a22' },
}

export const STYLE: ThemeSetArgs['style'] = {
  Text: { fontSize: 15, lineHeight: 23 },
  Heading: { fontWeight: 'semibold', letterSpacing: 0.2 },
  UserMessage: { ...card, backgroundColor: 'surface-2', color: 'text-primary', borderColor: 'border-accent', borderWidth: 1, radius: [16, 16, 4, 16] },
  AssistantMessage: { ...card, backgroundColor: 'surface-1', color: 'text-primary', borderColor: 'border', borderWidth: 1 },
  ToolUse: { backgroundColor: 'surface-2', radius: 10, paddingX: 10, borderColor: 'border', borderWidth: 1 },
}

export const BACKDROP: ThemeSetArgs['backdrop'] = {
  scene: 'aurora',
  glass: { blur: 2, opacity: 0.2 },
}
