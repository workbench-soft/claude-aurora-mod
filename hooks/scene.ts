// The still picture under the live scene: a starry night, the live scene's first frame.
// It holds no aurora and no land, so no other scene shows before the live one.
// Built once at load, from a fixed seed, so each load draws the same sky.

import { meteors, sparkles, stars } from './night-svg'

export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.star { fill: #ffffff; opacity: 0.7; animation: twinkle ease-in-out infinite alternate; }
.t0 { animation-duration: 3s; } .t1 { animation-duration: 4.5s; } .t2 { animation-duration: 6s; }
.sparkle { animation: sparkle 4s ease-in-out infinite alternate; transform-origin: 0 0; }
.meteor { opacity: 0; animation: fall linear infinite; }
@keyframes twinkle { from { opacity: 0.2; } to { opacity: 0.95; } }
@keyframes sparkle { from { transform: scale(0.5) rotate(0deg); opacity: 0.5; } to { transform: scale(1.3) rotate(20deg); opacity: 1; } }
@keyframes fall { 0% { opacity: 0; transform: translateX(0); } 2% { opacity: 1; } 9% { opacity: 0; transform: translateX(-720px); } 100% { opacity: 0; transform: translateX(-720px); } }
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02040b"/><stop offset="0.55" stop-color="#090d26"/><stop offset="1" stop-color="#161c3f"/></linearGradient>
<linearGradient id="tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.3" stop-color="#bfe9ff" stop-opacity="0.6"/><stop offset="1" stop-color="#bfe9ff" stop-opacity="0"/></linearGradient>
<linearGradient id="glint" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="1"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<linearGradient id="glintv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="1"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#dff4ff" stop-opacity="0.8"/><stop offset="1" stop-color="#dff4ff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
${stars}${sparkles}${meteors}
</svg>`
