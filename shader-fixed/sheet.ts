// Where the 2D view keeps the figures' pictures (`plates`): in a buffer of their own.
import { buffer } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { plateAt } from '../shader/plates'

export const SHEET: Buffer = buffer({ once: true, size: [1200, 864], float: 16, filter: 'linear' }, p => plateAt(p.cell))
export const SHEET_FROM = 0
export const SHEET_TALL = 864
