// Where the flight keeps the figures' pictures (`plates`): in the rows of `heights` past the map, as the shader has no pass left for them.
import { heights, HEIGHTS_SIZE } from './heights'
import { PLATES } from './plates'

export const SHEET = heights
/** The sheet's first row, and all the rows of its buffer. */
export const SHEET_FROM = HEIGHTS_SIZE.y
export const SHEET_TALL = HEIGHTS_SIZE.y + PLATES.y
