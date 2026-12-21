// Ridge lines for the SVG panorama: midpoint displacement between designed summits,
// and the shadowed face down the far slope of each peak.
import { seeded } from './random'

export type P = [number, number]

const rand = seeded(101)
const n = (v: number) => Math.round(v)

/** A ridge through the given summits and saddles, roughened between them. */
export function ridge(keys: P[], rough: number, levels = 5): P[] {
  const out: P[] = []
  for (let k = 0; k < keys.length - 1; k += 1) {
    let seg: P[] = [keys[k]!, keys[k + 1]!]
    let amp = rough * Math.abs(keys[k + 1]![0] - keys[k]![0]) / 200
    for (let l = 0; l < levels; l += 1) {
      const next: P[] = []
      for (let i = 0; i < seg.length - 1; i += 1) {
        const [x0, y0] = seg[i]!
        const [x1, y1] = seg[i + 1]!
        next.push(seg[i]!, [(x0 + x1) / 2, (y0 + y1) / 2 + (rand() - 0.5) * amp])
      }
      seg = [...next, seg[seg.length - 1]!]
      amp *= 0.5
    }
    out.push(...seg.slice(0, -1))
  }
  out.push(keys[keys.length - 1]!)

  return out.map(([x, y]) => [n(x), n(y)])
}

export const path = (pts: P[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}`
export const body = (pts: P[]) => `${path(pts)}L1640 1000L-40 1000Z`

/** The shadowed face of each peak: from its summit down the far slope to the next saddle. */
export function shadows(pts: P[]): string {
  let d = ''
  for (let i = 1; i < pts.length - 1; i += 1) {
    if (pts[i]![1] <= pts[i - 1]![1] && pts[i]![1] < pts[i + 1]![1]) {
      let j = i + 1
      while (j < pts.length - 1 && pts[j + 1]![1] >= pts[j]![1]) j += 1
      if (pts[j]![1] - pts[i]![1] < 14) continue
      const [sx, sy] = pts[i]!
      const span = pts[j]![0] - sx
      // The arete runs back up to the summit as a broken line, so the shade has no ruled edge.
      let arete = ''
      for (let t = 0.8; t > 0.1; t -= 0.2) {
        arete += `L${n(sx + span * (0.4 * t + 0.1 * (rand() - 0.5)))} ${n(sy + (790 - sy) * t)}`
      }
      d += `${path(pts.slice(i, j + 1))}L${n(pts[j]![0] - span * 0.2)} 790L${n(sx + span * 0.4)} 790${arete}Z`
      i = j - 1
    }
  }

  return d
}
