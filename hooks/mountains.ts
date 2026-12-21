// The land of the still scene, drawn to match the live one: two pale ranges far off in the haze,
// the main ridge with its two great summits, lit on one side and shaded on the other, snow lying
// in streaks down the rock, a dark foothill where the forest starts, and a snowfield in front.
// Ridges come from midpoint displacement between designed summits, so the slopes look natural.
// A noise filter roughens each face and lays the snow streaks, so no face is a flat polygon.
import { body, ridge, shadows } from './ridges'
import type { P } from './ridges'

const HAZE1 = ridge([[-40, 612], [150, 578], [330, 602], [520, 566], [720, 592], [900, 568], [1080, 596], [1260, 572], [1440, 598], [1640, 582]], 16, 4)
const HAZE2 = ridge([[-40, 646], [120, 604], [300, 636], [470, 596], [650, 630], [850, 602], [1020, 640], [1200, 606], [1400, 634], [1640, 610]], 20, 4)
const MAIN = ridge([[-40, 650], [60, 588], [150, 655], [330, 606], [520, 566], [640, 472], [672, 452], [700, 478], [790, 590], [900, 648], [1010, 614], [1130, 562], [1250, 478], [1300, 462], [1345, 482], [1420, 546], [1500, 522], [1560, 566], [1640, 606]], 34)
/** The foothill line the far forest stands on. */
export const FOOT = ridge([[-40, 722], [160, 700], [380, 728], [600, 708], [820, 734], [1040, 710], [1260, 730], [1460, 704], [1640, 718]], 14, 4)
/** The snowfield in front, rising to a bank on each side. */
export const NEAR = ridge([[-40, 806], [200, 836], [480, 854], [800, 860], [1100, 850], [1350, 818], [1640, 772]], 10, 4)

export const MOUNTAIN_STYLE = `
.haze1 { fill: #c3cbe6; } .haze2 { fill: #b0bbdc; } .foot { fill: #66719a; }
.m-lr { stop-color: #8f99c2; } .m-ls { stop-color: #ffffff; } .m-sr { stop-color: #6d78a6; } .m-ss { stop-color: #cfd8ee; }
.streak { flood-color: #ffffff; flood-opacity: 0.55; } .mist-c { stop-color: #f2f0f8; }
.g-top { stop-color: #f3f6fc; } .g-bot { stop-color: #c2cce4; }
@media (prefers-color-scheme: dark) {
  .haze1 { fill: #222c5a; } .haze2 { fill: #1b244e; } .foot { fill: #0e1631; }
  .m-lr { stop-color: #262f54; } .m-ls { stop-color: #cfe4ee; } .m-sr { stop-color: #0f1431; } .m-ss { stop-color: #62779f; }
  .streak { flood-color: #a9c4dd; flood-opacity: 0.3; } .mist-c { stop-color: #8fb3d1; }
  .g-top { stop-color: #40507a; } .g-bot { stop-color: #10172e; }
}
.mist { animation: mist 40s ease-in-out infinite alternate; }
@keyframes mist { from { transform: translateX(-120px); } to { transform: translateX(120px); } }
`

const snow = (id: string, rock: string, white: string, line: number) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${line - 60}" x2="0" y2="${line + 70}"><stop offset="0" class="${white}"/><stop offset="0.35" class="${white}"/><stop offset="1" class="${rock}"/></linearGradient>`

export const MOUNTAIN_DEFS = `${snow('m-lit', 'm-lr', 'm-ls', 560)}${snow('m-shade', 'm-sr', 'm-ss', 575)}
<linearGradient id="m-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mist-c" stop-opacity="0"/><stop offset="0.5" class="mist-c" stop-opacity="0.22"/><stop offset="1" class="mist-c" stop-opacity="0"/></linearGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g-top"/><stop offset="1" class="g-bot"/></linearGradient>
<radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></radialGradient>
<filter id="f-soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.6"/></filter>
<filter id="f-rock" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="0.013 0.007" numOctaves="5" seed="7" result="noise"/>
<feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" result="rough"/>
<feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  5 0 0 0 -2.7" result="veins"/>
<feFlood class="streak" result="white"/><feComposite in="white" in2="veins" operator="in" result="streaks"/>
<feComposite in="streaks" in2="rough" operator="in" result="snow"/>
<feMerge><feMergeNode in="rough"/><feMergeNode in="snow"/></feMerge></filter>`

const range = (pts: P[]) => `<g filter="url(#f-rock)"><path d="${body(pts)}" fill="url(#m-lit)"/><path d="${shadows(pts)}" fill="url(#m-shade)" filter="url(#f-soft)"/></g>`

export const MOUNTAINS = `
<path class="haze1" filter="url(#f-soft)" d="${body(HAZE1)}"/>
<path class="haze2" filter="url(#f-soft)" d="${body(HAZE2)}"/>
<rect class="mist" x="-300" y="570" width="2200" height="120" fill="url(#m-mist)"/>
${range(MAIN)}
<rect class="mist" x="-300" y="620" width="2200" height="130" fill="url(#m-mist)" style="animation-duration: 30s; animation-direction: alternate-reverse"/>
<path class="foot" filter="url(#f-soft)" d="${body(FOOT)}"/>
<path d="${body(NEAR)}" fill="url(#ground)"/>`
