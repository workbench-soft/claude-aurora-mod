// An alpine panorama under the aurora: three ranges of peaks, each lit on the
// side that faces the aurora and shadowed on the other, snow above a snowline,
// mist between the ranges and a pine forest in front.
// Ridges come from midpoint displacement between designed summits, so slopes
// look natural and the tallest peak keeps a Matterhorn-like hook.

import { body, ridge, shadows } from './ridges'
import type { P } from './ridges'
import { seeded } from './random'

const rand = seeded(303)
const n = (v: number) => Math.round(v)

const FAR = ridge([[-40, 600], [120, 520], [260, 575], [400, 500], [520, 560], [700, 470], [860, 545], [1000, 505], [1180, 560], [1320, 480], [1480, 545], [1640, 510]], 26)
const MAIN = ridge([[-40, 700], [90, 610], [210, 655], [330, 560], [430, 640], [560, 590], [690, 660], [800, 600], [905, 470], [960, 395], [978, 382], [990, 398], [1040, 520], [1080, 560], [1160, 610], [1270, 570], [1390, 640], [1500, 590], [1640, 650]], 22)
const MID = ridge([[-40, 780], [140, 700], [300, 760], [470, 690], [640, 770], [820, 720], [1000, 790], [1180, 705], [1360, 770], [1520, 715], [1640, 760]], 30)
const NEAR = ridge([[-40, 890], [260, 860], [560, 885], [880, 855], [1200, 885], [1640, 865]], 18, 4)

let trees = ''
for (let x = -30; x < 1640; x += 8 + rand() * 11) {
  const i = Math.max(0, Math.min(NEAR.length - 1, Math.round(((x + 40) / 1680) * (NEAR.length - 1))))
  const base = NEAR[i]![1] + 8
  const h = 24 + rand() * 34
  const w = h * 0.22
  trees += `M${n(x)} ${n(base - h)}L${n(x - w)} ${n(base - h * 0.5)}L${n(x + w)} ${n(base - h * 0.5)}ZM${n(x)} ${n(base - h * 0.75)}L${n(x - w * 1.5)} ${n(base)}L${n(x + w * 1.5)} ${n(base)}Z`
}

// [layer, lit rock, lit snow, shade rock, shade snow] for light mode, then dark.
const LAYERS: [string, string, string, string, string][] = [
  ['far', '#a7b0d4', '#f4f6fc', '#929cc6', '#dde3f3'],
  ['main', '#8f99c2', '#ffffff', '#737eac', '#d3dbf0'],
  ['mid', '#77819f', '#eef3fa', '#5f6889', '#c4cde3'],
]
const DARK: [string, string, string, string, string][] = [
  ['far', '#2a3460', '#9fb4d6', '#1d2549', '#6d80aa'],
  ['main', '#232b4d', '#dcf0f2', '#0f1431', '#6f84ad'],
  ['mid', '#121831', '#a5bdd0', '#080b1d', '#506390'],
]
const SNOWLINE: Record<string, number> = { far: 545, main: 600, mid: 735 }

const colors = (rows: typeof LAYERS) =>
  rows.map(([k, lr, ls, sr, ss]) => `.${k}-lr { stop-color: ${lr}; } .${k}-ls { stop-color: ${ls}; } .${k}-sr { stop-color: ${sr}; } .${k}-ss { stop-color: ${ss}; }`).join('\n')

export const MOUNTAIN_STYLE = `
${colors(LAYERS)}
.mist-c { stop-color: #f2f0f8; } .near-ridge { fill: #545d86; } .forest { fill: #444c74; }
@media (prefers-color-scheme: dark) {
${colors(DARK)}
  .mist-c { stop-color: #8fb3d1; } .near-ridge { fill: #060914; } .forest { fill: #02030a; }
}
.mist { animation: mist 40s ease-in-out infinite alternate; }
@keyframes mist { from { transform: translateX(-120px); } to { transform: translateX(120px); } }
`

const snowGradient = (id: string, rock: string, snow: string, line: number) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${line - 22}" x2="0" y2="${line + 22}"><stop offset="0" class="${snow}"/><stop offset="0.55" class="${snow}"/><stop offset="1" class="${rock}"/></linearGradient>`

export const MOUNTAIN_DEFS =
  LAYERS.map(([k]) => snowGradient(`${k}-lit`, `${k}-lr`, `${k}-ls`, SNOWLINE[k]!) + snowGradient(`${k}-shade`, `${k}-sr`, `${k}-ss`, SNOWLINE[k]! + 8)).join('') +
  '<linearGradient id="m-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mist-c" stop-opacity="0"/><stop offset="0.5" class="mist-c" stop-opacity="0.2"/><stop offset="1" class="mist-c" stop-opacity="0"/></linearGradient>'

const range = (k: string, pts: P[]) => `<path d="${body(pts)}" fill="url(#${k}-lit)"/><path d="${shadows(pts)}" fill="url(#${k}-shade)"/>`

export const MOUNTAINS = `
${range('far', FAR)}
<rect class="mist" x="-300" y="560" width="2200" height="140" fill="url(#m-mist)"/>
${range('main', MAIN)}
<rect class="mist" x="-300" y="680" width="2200" height="130" fill="url(#m-mist)" style="animation-duration: 30s; animation-direction: alternate-reverse"/>
${range('mid', MID)}
<path class="near-ridge" d="${body(NEAR)}"/>
<path class="forest" d="${trees}"/>
`
