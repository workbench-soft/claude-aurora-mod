// The terminal paints 1024 colour pairs at once and rounds the rest to their nearest, which makes bands.
// So the scene rounds its own colours to the finest steps that fit, with a dither pattern that hides the steps.

/** Below the terminal's 1024, so the stars' own pairs always fit. */
export const MOST_PAIRS = 1000
const STEPS = [2, 3, 4, 5, 6, 8, 10, 12, 16, 24, 32]
/** A 2 by 2 ordered dither, as a fraction of a step. */
const BAYER = [-0.375, 0.125, 0.375, -0.125]
/** The index in STEPS of the finest step the session's frames have needed so far. */
let held = 0

function round(colour: number, step: number, nudge: number) {
  let packed = 0

  for (const shift of [16, 8, 0]) {
    const level = Math.round(((colour >> shift) & 255) / step + nudge) * step
    packed |= Math.max(0, Math.min(255, level)) << shift
  }

  return packed
}

/** How many foreground and background pairs the cells use. */
export function countPairs(words: Uint32Array) {
  const pairs = new Set<number>()
  for (let at = 0; at < words.length; at += 3) pairs.add(words[at + 1]! * 16777216 + words[at + 2]!)
  return pairs.size
}

/** Rounds the cells' colours in place to the finest step that keeps them within MOST_PAIRS. */
export function fitPalette(words: Uint32Array, columns: number) {
  const exact = words.slice()

  // The step only grows within a session: a step that changes between frames flashes the whole sky.
  for (const step of STEPS.slice(held)) {
    for (let at = 0, cell = 0; at < words.length; at += 3, cell++) {
      const nudge = BAYER[(cell % columns) % 2 + (Math.floor(cell / columns) % 2) * 2]!
      words[at + 1] = round(exact[at + 1]!, step, nudge)
      words[at + 2] = round(exact[at + 2]!, step, nudge)
    }

    if (countPairs(words) <= MOST_PAIRS) return
    held = Math.min(held + 1, STEPS.length - 1)
  }
}
