import { expect, test } from 'claude-code/testing'

import { MOST_PAIRS, countPairs } from '../hooks/terminal-colour'
import { lightAt } from '../hooks/day'
import { ridge } from '../hooks/land'
import { frame } from '../hooks/terminal-scene'

const cells = (base64: string) => new Uint32Array(Uint8Array.fromBase64(base64).buffer)

test('a frame fills the window with a dark sky, a ridge and moving aurora', async () => {
  const columns = 120
  const rows = 40
  const a = cells(frame(columns, rows, 10))
  const b = cells(frame(columns, rows, 11))

  expect(a.length).toBe(columns * rows * 3)
  // Each cell is a quadrant block or a space, so it holds 2 by 2 pixels.
  expect([0x20, 0x2598, 0x259d, 0x2580, 0x2596, 0x258c, 0x259e, 0x259b]).toContain(a[0])
  // The top left is sky: a dark background, no default colour.
  expect((a[2] ?? 0) & 0xffffff).toBeLessThan(0x303030)
  // The bottom row is the ridge in every column.
  const bottom = (rows - 1) * columns * 3
  expect(ridge(0, rows * 2)).toBeGreaterThan(2)
  expect(a[bottom + 2]).toBe(b[bottom + 2])
  // The aurora moves between frames.
  expect(a.some((word, i) => word !== b[i])).toBe(true)
})

test('a whole day of frames keeps within the colour pairs the terminal holds', async () => {
  // The terminal snaps a new pair to an old one once it holds 1024, so the pairs of every frame count together.
  const all = new Uint32Array((300 / 10 + 1) * 120 * 34 * 3)
  for (let t = 0, at = 0; t <= 300; t += 10, at += 120 * 34 * 3) all.set(cells(frame(120, 34, t)), at)
  expect(countPairs(all)).toBeLessThanOrEqual(MOST_PAIRS)
})

test('the scene runs the desktop day: dark at midnight, a lighter sky at noon', async () => {
  const sky = (seconds: number) => (cells(frame(80, 30, seconds))[2] ?? 0) & 0xff
  // The first draw is the end of dusk. Midnight comes 60 seconds later and noon 210.
  expect(sky(210)).toBeGreaterThan(sky(60) + 40)
})

test('every night of the 8 day cycle has a moon, the first one too', async () => {
  for (let day = 0; day < 8; day++) expect(lightAt(day * 300, 80, 60).moonFull).toBeGreaterThan(0.1)
})
