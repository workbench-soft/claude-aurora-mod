// In the terminal's fullscreen layout, the chat's rows sit on a dark fill as wide as their text.
// The terminal counts the spaces between words as empty cells, so the scene behind the chat showed through them.
import type { BoxProps, ElementConstructor, Register, RenderChildren } from 'claude-code'

/** A dark slate near the night sky, so a card reads as part of the scene. */
const FILL = '#111829'

/** Whether a row draws where the scene shows behind the chat. */
export const isOverScene = (e: { surface: string; viewport?: { isFullscreen?: boolean } }) => e.surface === 'terminal' && e.viewport?.isFullscreen === true

/** The row as drawn, on the fill. */
export const card = (Box: ElementConstructor<BoxProps>, drawn: RenderChildren) => (
  <Box key="aurora-card" backgroundColor={FILL} alignSelf="flex-start">
    {drawn}
  </Box>
)

export function registerTerminalCards(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => (isOverScene(e) ? card($.ui.resolve(e).Box, await next(e)) : next(e)))
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => (isOverScene(e) ? card($.ui.resolve(e).Box, await next(e)) : next(e)))
}
