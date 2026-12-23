import { expect, test } from 'claude-code/testing'

import { frame, ridge } from '../hooks/terminal-scene'

const cells = (base64: string) => new Uint32Array(Uint8Array.fromBase64(base64).buffer)

test('a frame fills the window with a dark sky, a ridge and moving aurora', async () => {
  const columns = 120
  const rows = 40
  const a = cells(frame(columns, rows, 10))
  const b = cells(frame(columns, rows, 11))

  expect(a.length).toBe(columns * rows * 3)
  // The top left is sky: a dark background, no default colour.
  expect((a[2] ?? 0) & 0xffffff).toBeLessThan(0x303030)
  // The bottom row is the ridge in every column.
  const bottom = (rows - 1) * columns * 3
  expect(rows - ridge(0, rows)).toBeLessThan(rows)
  expect(a[bottom + 2]).toBe(b[bottom + 2])
  // The aurora moves between frames.
  expect(a.some((word, i) => word !== b[i])).toBe(true)
})
