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

/** A message's text cut at its blank lines, keeping a code fence whole. */
export function paragraphs(text: string) {
  const parts: string[] = []
  let current: string[] = []
  let isFenced = false

  for (const line of text.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) isFenced = !isFenced
    if (!isFenced && line.trim() === '') {
      if (current.length > 0) parts.push(current.join('\n'))
      current = []
    } else current.push(line)
  }

  if (current.length > 0) parts.push(current.join('\n'))
  return parts
}

/** A message with each paragraph drawn by the engine on its own fill, so blank lines between them show the scene. */
export async function paragraphCards<E extends { props: { text: string } }>(Box: ElementConstructor<BoxProps>, e: E, next: (e: E) => Promise<RenderChildren>) {
  const parts = paragraphs(e.props.text)
  if (parts.length < 2) return card(Box, await next(e))

  // Only the first paragraph keeps the reply's opening bullet.
  const drawn = await Promise.all(parts.map((text, i) => next({ ...e, props: { ...e.props, text, ...(i > 0 && 'isFirstOfReply' in e.props ? { isFirstOfReply: false } : {}) } })))

  return (
    <Box flexDirection="column" gap={1}>
      {drawn.map((part, i) => (
        <Box key={`aurora-card-${i}`} backgroundColor={FILL} alignSelf="flex-start">
          {part}
        </Box>
      ))}
    </Box>
  )
}

export function registerTerminalCards(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => (isOverScene(e) ? card($.ui.resolve(e).Box, await next(e)) : next(e)))
  on('ui.render', { component: 'CommandOutput' }, async ($, e, next) => (isOverScene(e) ? card($.ui.resolve(e).Box, await next(e)) : next(e)))
}
