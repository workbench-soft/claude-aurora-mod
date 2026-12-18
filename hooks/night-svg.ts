// The SVG night's small lights: stars, sparkles, falling stars and aurora rays.
// Built once at load from a fixed seed, so each load draws the same sky.
import { seeded } from './random'

const rand = seeded(7)
const n = (v: number) => Math.round(v * 10) / 10

export let stars = ''
for (let i = 0; i < 110; i += 1) {
  const r = n(0.5 + rand() * rand() * 1.8)
  stars += `<circle class="star t${i % 3}" cx="${n(rand() * 1600)}" cy="${n(rand() * 620)}" r="${r}" style="animation-delay: -${n(rand() * 6)}s"/>`
}

// A few bright stars with a soft four point sparkle.
export let sparkles = ''
for (let i = 0; i < 9; i += 1) {
  const x = n(80 + rand() * 1440)
  const y = n(30 + rand() * 420)
  sparkles += `<g transform="translate(${x} ${y})"><g class="sparkle" style="animation-delay: -${n(rand() * 5)}s"><rect x="-9" y="-0.6" width="18" height="1.2" fill="url(#glint)"/><rect x="-0.6" y="-9" width="1.2" height="18" fill="url(#glintv)"/><circle r="1.8" fill="#ffffff"/></g></g>`
}

// Falling stars: each crosses the sky once per cycle, at its own angle and pace.
export let meteors = ''
for (let i = 0; i < 7; i += 1) {
  const x = n(500 + rand() * 1200)
  const y = n(rand() * 280)
  const angle = n(-18 - rand() * 22)
  meteors += `<g transform="translate(${x} ${y}) rotate(${angle})"><g class="meteor" style="animation-duration: ${n(6 + rand() * 7)}s; animation-delay: -${n(rand() * 12)}s"><line x1="0" y1="0" x2="190" y2="0" stroke="url(#tail)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.4" fill="#ffffff"/><circle r="6" fill="url(#halo)"/></g></g>`
}

export let rays = ''
for (let i = 0; i < 44; i += 1) {
  const x = n(rand() * 1600)
  rays += `<rect class="ray" x="${x}" y="${n(90 + rand() * 120)}" width="${n(6 + rand() * 16)}" height="${n(260 + rand() * 220)}" style="animation-duration: ${n(2.5 + rand() * 3)}s; animation-delay: -${n(rand() * 5)}s"/>`
}
