// The spruce forest of the still scene: a far row melting into the mist along the foothills,
// a nearer row below it, and tall dark stands on both banks of the snowfield in front.
// Each spruce is its own path of drooping tiers, so no two share a height, a width or a bough.
import { FOOT, NEAR } from './mountains'
import { seeded } from './random'
import type { P } from './ridges'

const rand = seeded(909)
const n = (v: number) => Math.round(v)

/** The height of a ridge line under `x`. */
const at = (line: P[], x: number) => {
  const i = Math.max(1, line.findIndex(([px]) => px >= x))
  const [x0, y0] = line[i - 1]!
  const [x1, y1] = line[i]!

  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1)
}

/** One spruce: down the left side tip by tip, across the foot of the trunk, back up the right. */
const spruce = (x: number, base: number, h: number) => {
  const tiers = 5 + Math.floor(rand() * 4)
  const w = h * (0.2 + 0.08 * rand())
  const left: string[] = []
  const right: string[] = []
  for (let i = 1; i <= tiers; i += 1) {
    const y = base - h + (h * 0.95 * i) / tiers
    const half = w * Math.pow(i / tiers, 0.9)
    const l = half * (0.8 + 0.4 * rand())
    const r = half * (0.8 + 0.4 * rand())
    left.push(`L${n(x - l)} ${n(y + h * 0.035)}L${n(x - l * 0.42)} ${n(y - h * 0.012)}`)
    right.unshift(`L${n(x + r * 0.42)} ${n(y - h * 0.012)}L${n(x + r)} ${n(y + h * 0.035)}`)
  }

  return `M${n(x)} ${n(base - h)}${left.join('')}L${n(x - h * 0.012)} ${n(base)}L${n(x + h * 0.012)} ${n(base)}${right.join('')}Z`
}

/** A row of spruces standing on a ridge line, sunk a little below it so no foot hangs in the air. */
const row = (line: P[], from: number, to: number, step: number, low: number, high: number, sink: number) => {
  let d = ''
  for (let x = from; x < to; x += step * (0.5 + rand())) {
    d += spruce(x, at(line, x) + sink * (0.6 + 0.8 * rand()), low + (high - low) * rand() * rand())
  }

  return d
}

export const FOREST_STYLE = `
.tree-far { fill: #66719a; } .tree-mid { fill: #56618a; } .tree-near { fill: #2c3555; } .tree-front { fill: #1b2240; }
@media (prefers-color-scheme: dark) {
  .tree-far { fill: #0e1631; } .tree-mid { fill: #080d20; } .tree-near { fill: #070c1c; } .tree-front { fill: #03060f; }
}`

export const FOREST = `
<path class="tree-far" filter="url(#f-soft)" d="${row(FOOT, -30, 1640, 11, 20, 44, 6)}"/>
<path class="tree-mid" d="${row(FOOT, -30, 1640, 19, 30, 62, 50)}"/>
<rect class="mist" x="-300" y="745" width="2200" height="90" fill="url(#m-mist)" style="animation-duration: 36s"/>
<path class="tree-near" d="${row(NEAR, -40, 360, 22, 50, 105, -18)}${row(NEAR, 1250, 1640, 22, 50, 105, -18)}${row(NEAR, 380, 1230, 120, 30, 62, 6)}"/>
<path class="tree-front" d="${row(NEAR, -40, 250, 30, 80, 170, 40)}${row(NEAR, 1370, 1640, 30, 80, 170, 40)}"/>`
