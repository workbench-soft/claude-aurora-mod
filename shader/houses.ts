// The buildings of the flight, about 1 wide with the ground at y 0: the village houses by the lake, seen from a corner with
// their gable end and long side, the climbers' hut, the chapel and the stave church. `kind` 0 to 5 is a house by the lake,
// 6 the hut, 7 the chapel, 8 the stave church, 10 and up a red, yellow or blue house of the valley village with a turf roof.
// `snow` whitens the roofs; `t` drives the chimney smoke. Each answers x its shade, y its cover.
import { floor, fract, max, min, sin, smoothstep, vec2 } from 'claude-code/shader'
import { box, BRIGHT, CREAM, DARK, ellipse, fill, ink, LAMP, limb, over, patch, RED, roof, SKYBLUE, STONE, thin, WHITE, WOOD, YELLOW } from './figure'

/** A window: lit by night for `lit` 1, else a dark pane. */
const pane = (drawn: vec2, p: vec2, c: vec2, half: vec2, e: number, lit: number) => vec2(ink(drawn, box(p, c, half), e, lit > 0.5 ? LAMP : DARK, 0.2))

/** Smoke rising from a chimney top at `c`, drifting with the wind. */
const smoke = (drawn: vec2, p: vec2, c: vec2, e: number, t: number, thick: number) => {
  let out = vec2(drawn)
  for (let k = 0; k < 4; k += 1) {
    const age = fract(t * 0.12 + k * 0.25)
    const at = vec2(c + vec2(age * 0.35 + 0.05 * sin(age * 6 + k), age * 0.75))
    out = vec2(over(out, fill(ellipse(p, at, vec2(0.04 + 0.11 * age)), e) * 0.5 * (1 - age) * smoothstep(0, 0.1, age) * thick, STONE, 0.95))
  }

  return out
}

const house = (p: vec2, e: number, kind: number, snow: number, t: number) => {
  const hut = kind > 5.5 && kind < 6.5 ? 1 : 0
  const painted = kind > 9.5 ? 1 : 0
  const wall = painted > 0.5 ? (kind - 3 * floor(kind / 3) < 0.5 ? YELLOW : kind - 3 * floor(kind / 3) < 1.5 ? BRIGHT : SKYBLUE) : hut > 0.5 ? WOOD : kind - 3 * floor(kind / 3) < 0.5 ? WOOD : kind - 3 * floor(kind / 3) < 1.5 ? WHITE : CREAM
  const tiles = snow > 0.5 ? WHITE : hut + painted > 0.5 || kind - 2 * floor(kind / 2) > 0.5 ? DARK : RED
  const h = 0.42 + 0.08 * fract(kind * 0.37)
  let drawn = vec2(0)
  drawn = vec2(ink(drawn, box(p, vec2(0.02, -0.01), vec2(0.5, 0.035 + 0.03 * hut)), e, STONE, 0.2))
  // The long side, in shade, under its roof running back from the gable.
  drawn = vec2(ink(drawn, box(p, vec2(0.22, h * 0.5), vec2(0.28, h * 0.5)), e, wall, 0.32))
  const lights = fract(kind * 0.71)
  drawn = vec2(pane(drawn, p, vec2(0.08, h * 0.6), vec2(0.04, 0.05), e, lights > 0.25 ? 1 : 0))
  drawn = vec2(pane(drawn, p, vec2(0.4, h * 0.6), vec2(0.04, 0.05), e, lights > 0.6 ? 1 : 0))
  const side = patch(p, vec2(-0.02, h - 0.03), vec2(0.56, h - 0.03), vec2(0.36, h + 0.3), vec2(-0.28, h + 0.3))
  drawn = vec2(ink(drawn, side, e, tiles, 0.32 + 0.12 * smoothstep(0.4, 0.6, fract(p.y * 28))))
  // The chimney and its smoke, thicker in the cold.
  drawn = vec2(ink(drawn, box(p, vec2(0.26, h + 0.24), vec2(0.035, 0.09)), e, STONE, 0.45))
  drawn = vec2(smoke(drawn, p, vec2(0.26, h + 0.34), e, t + kind * 3, 0.5 + 0.5 * snow))
  // The gable end, in the light, with its door and two windows, and the roof's edge over it.
  drawn = vec2(ink(drawn, box(p, vec2(-0.28, h * 0.5), vec2(0.22, h * 0.5)), e, wall, 0.62))
  // Under the roof the gable is boarded with dark timber.
  drawn = vec2(ink(drawn, roof(p, -0.48, -0.08, h - 0.01, h + 0.235), e, WOOD, 0.45 + 0.2 * smoothstep(0.4, 0.6, fract(p.x * 40))))
  drawn = vec2(ink(drawn, box(p, vec2(-0.28, 0.1), vec2(0.05, 0.1)), e, WOOD, 0.12))
  drawn = vec2(pane(drawn, p, vec2(-0.41, h * 0.62), vec2(0.035, 0.045), e, lights > 0.4 ? 1 : 0))
  drawn = vec2(pane(drawn, p, vec2(-0.15, h * 0.62), vec2(0.035, 0.045), e, hut + (lights > 0.15 ? 1 : 0)))
  const eaves = max(roof(p, -0.56, 0, h - 0.035, h + 0.3), -roof(p, -0.47, -0.09, h, h + 0.235))

  return vec2(ink(drawn, eaves, e, tiles, 0.5))
}

/** The white chapel with its red roof and a dark spire. */
const chapel = (p: vec2, e: number, snow: number) => {
  let drawn = vec2(0)
  drawn = vec2(ink(drawn, box(p, vec2(-0.15, 0.2), vec2(0.33, 0.24)), e, WHITE, 0.5))
  drawn = vec2(ink(drawn, roof(p, -0.52, 0.22, 0.42, 0.68), e, snow > 0.5 ? WHITE : RED, 0.35))
  drawn = vec2(pane(drawn, p, vec2(-0.3, 0.22), vec2(0.035, 0.07), e, 1))
  drawn = vec2(pane(drawn, p, vec2(-0.05, 0.22), vec2(0.035, 0.07), e, 1))
  drawn = vec2(ink(drawn, box(p, vec2(0.3, 0.4), vec2(0.1, 0.44)), e, WHITE, 0.62))
  drawn = vec2(ink(drawn, ellipse(p, vec2(0.3, 0.7), vec2(0.04)), e, DARK, 0.2))
  drawn = vec2(ink(drawn, roof(p, 0.18, 0.42, 0.83, 1.4), e, snow > 0.5 ? WHITE : DARK, 0.45))

  return vec2(over(drawn, thin(min(limb(p, vec2(0.3, 1.38), vec2(0.3, 1.52), 0, 0), limb(p, vec2(0.26, 1.47), vec2(0.34, 1.47), 0, 0)), 0.012, e), STONE, 0.9))
}


/** A stave church of tarred timber: three tiers of steep shingled roofs, each smaller than the one below, a pointed spire,
 * and dragon heads curling up from the gable ends. */
const stave = (p: vec2, e: number, snow: number) => {
  const shingle = snow > 0.5 ? WHITE : DARK
  let drawn = vec2(ink(vec2(0), box(p, vec2(0, 0.17), vec2(0.36, 0.17)), e, WOOD, 0.4 + 0.15 * smoothstep(0.4, 0.6, fract(p.x * 30))))
  drawn = vec2(ink(drawn, box(p, vec2(0, 0.08), vec2(0.05, 0.08)), e, DARK, 0.1))
  drawn = vec2(pane(drawn, p, vec2(-0.2, 0.2), vec2(0.025, 0.04), e, 1))
  drawn = vec2(pane(drawn, p, vec2(0.2, 0.2), vec2(0.025, 0.04), e, 1))
  // Each tier: its roof, then the next wall standing on it. k 0 is the widest.
  for (let k = 0; k < 3; k += 1) {
    const half = 0.46 - 0.15 * k
    const base = 0.33 + 0.3 * k
    drawn = vec2(ink(drawn, roof(p, -half, half, base, base + 0.27 - 0.03 * k), e, shingle, 0.3 + 0.15 * smoothstep(0.4, 0.6, fract(p.y * 40))))
    drawn = vec2(over(drawn, thin(min(limb(p, vec2(-half, base), vec2(-half - 0.06, base + 0.1), 0, 0), limb(p, vec2(half, base), vec2(half + 0.06, base + 0.1), 0, 0)), 0.014, e), WOOD, 0.3))
    drawn = vec2(ink(drawn, box(p, vec2(0, base + 0.22), vec2(max(half - 0.2, 0.02), 0.08)), e, WOOD, 0.5))
  }

  return vec2(ink(drawn, roof(p, -0.07, 0.07, 1.08, 1.55), e, shingle, 0.4))
}

export const building = (p: vec2, e: number, kind: number, snow: number, t: number) =>
  vec2(kind > 7.5 && kind < 8.5 ? stave(p, e, snow) : kind > 6.5 && kind < 7.5 ? chapel(p, e, snow) : house(p, e, kind, snow, t))
