// How far the chat is scrolled back, for the camera: 0 at the foot, 1 at the first message.
// The app tells a mod which rows of each message are on screen (`onScreen`), not where the chat stands,
// so this keeps the messages in the order they were first drawn and finds the last one in view.
// The desktop app sends no `onScreen` yet (checked 2026-12-22), so there this stays 0 until it does.
import type { Register } from 'claude-code'

import { isOverScene, paragraphCards } from './terminal-cards'

const order: string[] = []
const known = new Set<string>()
const shown = new Set<string>()
/** Read by the backdrop's hook. */
export const chat = { back: 0 }

/** Works out `chat.back` again, and says whether it moved. Rounded, so a small scroll redraws the backdrop once, not on every row. */
const measure = () => {
  let last = -1
  order.forEach((id, i) => (shown.has(id) ? (last = i) : undefined))
  const after = last < 0 ? 0 : order.length - 1 - last
  const back = order.length < 2 ? 0 : Math.round((after / (order.length - 1)) * 40) / 40
  const moved = back !== chat.back
  chat.back = back

  return moved
}

/** Notes a message drawn, and whether it is on screen; says whether `chat.back` moved. */
const seen = (id: string, onScreen: object | null | undefined) => {
  if (!known.has(id)) {
    known.add(id)
    order.push(id)
  }
  if (onScreen === undefined) {
    return false
  }
  onScreen === null ? shown.delete(id) : shown.add(id)

  return measure()
}

export function registerChatScroll(on: Parameters<Register>[0]) {
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (seen(e.requestId, e.props.onScreen)) {
      $.ui.invalidate('ui.render')
    }

    return isOverScene(e) ? paragraphCards($.ui.resolve(e).Box, e, next) : next(e)
  })
  on('ui.render', { component: 'AssistantMessage' }, async ($, e, next) => {
    if (seen(e.requestId, e.props.onScreen)) {
      $.ui.invalidate('ui.render')
    }

    return isOverScene(e) ? paragraphCards($.ui.resolve(e).Box, e, next) : next(e)
  })
}
