// An aurora night: bright curtains that sway and pulse, shimmering rays,
// a twinkling star field, falling stars and a mountain ridge below.
// Every part has a resting place, so the scene looks finished with motion off.
// Built once at load, from a fixed seed, so each load draws the same sky.

import { FOREST, FOREST_STYLE } from './forest-svg'
import { MOUNTAINS, MOUNTAIN_DEFS, MOUNTAIN_STYLE } from './mountains'
import { meteors, rays, sparkles, stars } from './night-svg'

const n = (v: number) => Math.round(v * 10) / 10

const band = (id: string, color: string, peak: number) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="${color}" stop-opacity="0"/><stop offset="0.5" class="${color}" stop-opacity="${n(peak * 0.6)}"/><stop offset="0.72" class="${color}" stop-opacity="${peak}"/><stop offset="1" class="${color}" stop-opacity="0"/></linearGradient>`

/** The land waits under the frame while the sky shows alone, then rises into place. Reduce Motion shows it at once. */
const LAND_IN = `
.land { animation: land-in 5s cubic-bezier(0.45, 0, 0.55, 1) 4s both; }
@keyframes land-in { from { transform: translateY(640px); } to { transform: translateY(0); } }
@media (prefers-reduced-motion: reduce) { .land { animation: none; } }`

const scene = (skyFirst: boolean) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.top { stop-color: #d9e0f5; } .mid { stop-color: #e6e3f4; } .bottom { stop-color: #f4eef6; }
.g1 { stop-color: #6fd0b8; } .g2 { stop-color: #b9f3dc; } .crest { stop-color: #e6fff2; }
.b1 { stop-color: #79a3ea; } .v1 { stop-color: #a593f2; } .p1 { stop-color: #f0a9cb; }
.curtains { opacity: 0.6; } .rays { opacity: 0.3; } .night { display: none; }
@media (prefers-color-scheme: dark) {
  .top { stop-color: #02040b; } .mid { stop-color: #090d26; } .bottom { stop-color: #161c3f; }
  .g1 { stop-color: #1fe39b; } .g2 { stop-color: #9dffd0; } .crest { stop-color: #eafff4; }
  .b1 { stop-color: #2b8cff; } .v1 { stop-color: #8a52ff; } .p1 { stop-color: #ff4f9a; }
  .curtains { opacity: 1; } .rays { opacity: 0.7; } .night { display: inline; }
}
.c { transform-box: fill-box; transform-origin: 50% 50%; animation: ease-in-out infinite alternate; }
.ca { animation-name: sway-a; animation-duration: 9s; }
.cb { animation-name: sway-b; animation-duration: 12s; }
.cd { animation-name: sway-b; animation-duration: 7s; opacity: 0.8; }
.ce { animation-name: sway-a; animation-duration: 6s; animation-direction: alternate-reverse; }
.cc { animation-name: sway-a; animation-duration: 15s; animation-direction: alternate-reverse; opacity: 0.8; }
.shift { opacity: 0; animation: sway-a 9s ease-in-out infinite alternate, shift 7s ease-in-out infinite alternate; }
.pulse { animation: pulse 5s ease-in-out infinite alternate; }
.ray { fill: url(#rayfill); opacity: 0.35; animation: shimmer ease-in-out infinite alternate; }
.rays { animation: drift 10s ease-in-out infinite alternate; }
.glow { opacity: 0.6; animation: breathe 6s ease-in-out infinite alternate; }
.star { fill: #ffffff; opacity: 0.7; animation: twinkle ease-in-out infinite alternate; }
.t0 { animation-duration: 3s; } .t1 { animation-duration: 4.5s; } .t2 { animation-duration: 6s; }
.sparkle { animation: sparkle 4s ease-in-out infinite alternate; transform-origin: 0 0; }
.meteor { opacity: 0; animation: fall linear infinite; }
@keyframes sway-a { from { transform: translateX(-180px) rotate(-10deg) scaleY(0.75); } to { transform: translateX(180px) rotate(9deg) scaleY(1.3); } }
@keyframes sway-b { from { transform: translateX(160px) rotate(9deg) scaleY(1.25); } to { transform: translateX(-190px) rotate(-11deg) scaleY(0.75); } }
@keyframes shift { from { opacity: 0; } to { opacity: 0.85; } }
@keyframes pulse { from { opacity: 0.75; } to { opacity: 1; } }
@keyframes shimmer { from { opacity: 0.08; } to { opacity: 0.7; } }
@keyframes drift { from { transform: translateX(-140px); } to { transform: translateX(140px); } }
@keyframes breathe { from { opacity: 0.4; } to { opacity: 0.9; } }
@keyframes twinkle { from { opacity: 0.2; } to { opacity: 0.95; } }
@keyframes sparkle { from { transform: scale(0.5) rotate(0deg); opacity: 0.5; } to { transform: scale(1.3) rotate(20deg); opacity: 1; } }
@keyframes fall { 0% { opacity: 0; transform: translateX(0); } 2% { opacity: 1; } 9% { opacity: 0; transform: translateX(-720px); } 100% { opacity: 0; transform: translateX(-720px); } }
${MOUNTAIN_STYLE}${FOREST_STYLE}${skyFirst ? LAND_IN : ''}</style>
<defs>${MOUNTAIN_DEFS}
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="top"/><stop offset="0.55" class="mid"/><stop offset="1" class="bottom"/></linearGradient>
${band('green', 'g1', 0.95)}${band('blue', 'b1', 0.8)}${band('violet', 'v1', 0.75)}${band('pink', 'p1', 0.6)}${band('crest', 'crest', 0.55)}
<linearGradient id="rayfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="g2" stop-opacity="0"/><stop offset="0.7" class="g2" stop-opacity="0.75"/><stop offset="1" class="g2" stop-opacity="0"/></linearGradient>
<linearGradient id="tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.3" stop-color="#bfe9ff" stop-opacity="0.6"/><stop offset="1" stop-color="#bfe9ff" stop-opacity="0"/></linearGradient>
<linearGradient id="glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="1"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<linearGradient id="glintv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="1"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#dff4ff" stop-opacity="0.8"/><stop offset="1" stop-color="#dff4ff" stop-opacity="0"/></radialGradient>
<radialGradient id="horizon" cx="0.5" cy="0.85" r="0.6"><stop offset="0" class="g1" stop-opacity="0.45"/><stop offset="1" class="g1" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<g class="night">${stars}${sparkles}</g>
<rect class="glow" width="1600" height="1000" fill="url(#horizon)"/>
<g class="curtains"><g class="pulse">
<rect class="c cb" x="-700" y="-60" width="3000" height="440" fill="url(#violet)"/>
<rect class="c ca" x="-700" y="100" width="3000" height="470" fill="url(#green)"/>
<rect class="c shift" x="-700" y="100" width="3000" height="470" fill="url(#blue)"/>
<rect class="c cd" x="-700" y="240" width="3000" height="320" fill="url(#green)"/>
<rect class="c ce" x="-700" y="360" width="3000" height="120" fill="url(#crest)"/>
<rect class="c cc" x="-700" y="520" width="3000" height="340" fill="url(#pink)"/>
</g></g>
<g class="rays">${rays}</g>
<g class="night">${meteors}</g>
<g class="land">${MOUNTAINS}${FOREST}</g>
<rect width="1600" height="1000" fill="url(#vignette)"/>
</svg>`

/** The fixed view's still scene: the land stands from the first moment. */
export const SCENE = scene(false)
/** The flight view's: the sky alone at first, as the flight starts on the sky and tilts down to the land. */
export const SKY_FIRST = scene(true)
