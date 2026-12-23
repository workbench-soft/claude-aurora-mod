// The Milky Way: a band of stars, glow and dark dust lanes across the night sky. It is fixed to the world,
// so it holds while the camera turns. The glow and the dust are drawn once into a texture, with the star map of `night` under them. The point stars
// are drawn each frame and hold a steady light, since a shader that flashes gets stopped.
import { abs, atan, buffer, clamp, cos, dot, exp, floor, fract, min, mix, sin, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { NIGHT } from './daylight'
import { starCell, starLight, starTexel } from './night'
import { fbm2, hash2, noise2, step01 } from '../shader/noise'
import { CLOUDS, ECLIPSE, MOON_FULL, STORM } from './weather'

/** The band's frame: toward its bright core, low on the right; along it, up and to the left; and its pole. */
const MW_CORE = vec3(0.2158, 0.1494, 0.9649)
const MW_ALONG = vec3(-0.5448, 0.8385, -0.008)
const MW_POLE = vec3(-0.8103, -0.524, 0.2624)
/** The part of the band the texture holds, in radians along and across. The rest is under the horizon or above the screen. */
const MW_FROM = vec2(-0.3, -0.33)
const MW_SPAN = vec2(1.05, 0.66)

/** One texel of the band, x along it from the core and y across: rgb the glow with the dust taken out, a how thick the stars are. */
const galaxyAt = (uv: vec2) => {
  const g = vec2(MW_FROM + uv * MW_SPAN)
  const l = g.x
  const b = g.y + 0.05 * (fbm2(vec2(g.x * 1.3 + 2, g.y * 1.3)) - 0.5)
  const disk = exp(-b * b / 0.016) * (0.3 + 0.7 * exp(-l * l / 1.4))
  const bulge = exp(-l * l / 0.09 - b * b / 0.03)
  // Clouds of stars too far to tell apart.
  const lum = (disk * 0.5 + bulge * 0.9) * (0.45 + 1.1 * fbm2(vec2(l * 5 + 7, g.y * 9 + 7)))
  // Dust: torn clumps, most of them along a rift down the middle of the band.
  const flat = vec2(l * 5, g.y * 11)
  const q = vec2(flat + (vec2(fbm2(vec2(flat + 3)), fbm2(vec2(flat + 9.7))) - 0.5) * 0.9)
  const off = (b - 0.015 * sin(l * 3 + 1)) / 0.03
  const cover = fbm2(vec2(q + 11)) * 0.62 + fbm2(vec2(q * 3.1 + 5)) * 0.3 + 0.22 * exp(-off * off)
  const dust = smoothstep(0.4, 0.68, cover) * exp(-b * b / 0.025)
  // Cool arms and a warm core. Dust takes out blue first, so a lane's edge turns warm.
  const tint = vec3(mix(vec3(0.62, 0.74, 1), vec3(1, 0.82, 0.58), min(bulge * 1.3 + 0.15, 1)))
  const lit = vec3(tint * lum * exp(vec3(2.2, 2.8, 3.6) * -dust))
  const pink = vec3(vec3(0.9, 0.25, 0.4) * smoothstep(0.72, 0.85, noise2(vec2(g * 11 + 3))) * disk * 0.25 * (1 - dust))

  // It fades at the texture's edge, and in the haze low over the horizon.
  const up = sqrt(1 - g.y * g.y) * (MW_CORE.y * cos(l) + MW_ALONG.y * sin(l)) + g.y * MW_POLE.y
  const edge = smoothstep(0, 0.06, uv.x) * smoothstep(1, 0.94, uv.x) * smoothstep(0, 0.08, uv.y) * smoothstep(1, 0.92, uv.y)

  return vec4(vec4((lit + pink) * 0.45, lum * exp(-dust * 2.5)) * edge * mix(0.25, 1, smoothstep(0.03, 0.3, up)))
}

/** Rows of the sky's texture: the band's 256, 4 empty, then the star map's 104. */
const BAND_ROWS = 256
const STAR_ROW = 260
const SKY_ROWS = 364

/** The band and the star map, drawn once into one texture, since the flight view has no pass to spare.
 *  It is small, since a read of a large texture costs the picture its sharpness. */
export const galaxy: Buffer = buffer({ once: true, size: [416, SKY_ROWS], filter: 'linear' }, p => {
  const row = floor(p.cell.y)
  if (row < BAND_ROWS) {
    return galaxyAt(vec2(p.uv.x, (row + 0.5) / BAND_ROWS))
  }
  if (row < STAR_ROW) {
    return vec4(0)
  }

  return starTexel(vec2(floor(p.cell.x), row - STAR_ROW))
})

/** The real stars along a ray, from the star map in the sky's texture (`night`). */
export const stars = (rd: vec3) => {
  const at = vec4(starCell(rd))
  if (at.y < 0) {
    return vec3(0)
  }

  return starLight(at, vec4(galaxy.at(vec2(at.z, at.w + STAR_ROW))))
}

/** One grid of steady point stars: a cell holds a star more often where the band is thick. */
const bandStars = (g: vec2, n: number, thick: number) => {
  const cell = vec2(floor(vec2(g * n)))
  const h = hash2(vec2(cell + n))
  const k = hash2(vec2(cell + 3.1))
  const w = fract(h * 113.7)
  const spot = vec2(fract(vec2(g * n)) - 0.5 - (vec2(k, fract(k * 57.3)) - 0.5) * 0.7)
  const star = step01(h - 0.985 + 0.45 * thick) * exp(-dot(spot, spot) * 70) * (0.25 + 0.75 * w * w)

  return vec3(mix(vec3(1, 0.85, 0.7), vec3(0.75, 0.85, 1), fract(k * 311.1)) * star)
}

/** The Milky Way along a ray: out at night, dimmer under a bright moon, cloud or storm. */
export const milkyWay = (rd: vec3) => {
  if (NIGHT <= 0) {
    return vec3(0)
  }
  const g = vec2(atan(dot(rd, MW_ALONG), dot(rd, MW_CORE)), dot(rd, MW_POLE))
  // Off the band's patch the read stays on its faded edge: past it lie the star map's rows, which would show as a pale glow.
  const m = vec4(galaxy.sample(vec2(clamp(vec2((g - MW_FROM) / MW_SPAN), vec2(0), vec2(1)) * vec2(1, BAND_ROWS / SKY_ROWS))))
  // Far from the band its grid stretches, so the stars stop there.
  const points = vec3((bandStars(g, 200, m.a) + bandStars(g, 340, m.a) * 0.6) * clamp(2.5 - 4 * abs(g.y), 0, 1))
  const dim = NIGHT * NIGHT * (1 - 0.7 * MOON_FULL * (1 - 0.8 * ECLIPSE)) * (1 - 0.6 * smoothstep(0.5, 0.85, CLOUDS)) * (1 - 0.8 * STORM)

  // Held well back: a faint band behind the stars, as the eye sees it.
  return vec3((m.rgb + points * (0.3 + m.a)) * dim * 0.25)
}
