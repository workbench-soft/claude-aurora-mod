// A golden eagle, its wings 1 long each, seen banking: the wings spread to both sides, the tail fanned below, the head above.
// `flap` is the wingbeat in radians and `beat` how hard it beats, 0 for a glide. It answers its color times its cover, and its cover.
import { abs, min, sin, smoothstep, vec2, vec4 } from 'claude-code/shader'
import { ellipse, ink, limb, patch, RUST, WOOD } from './figure'

/** A wing from the shoulder `root`: the arm out to the wrist, the hand on to the tip, and five flight feathers spread like fingers. */
const wing = (p: vec2, root: vec2, wrist: vec2, tip: vec2) => {
  const out = vec2((tip - wrist) * 0.22)
  const back = vec2(-out.y, out.x)
  let d = min(limb(p, root, wrist, 0.17, 0.15), limb(p, wrist, tip, 0.15, 0.06))
  for (let k = 0; k < 5; k += 1) {
    const from = vec2(wrist + (tip - wrist) * (0.55 + 0.09 * k))
    d = min(d, limb(p, from, vec2(from + out * (1.5 - 0.12 * k) + back * (0.5 - 0.42 * k)), 0.034, 0.012))
  }

  return d
}

/** The wings spread wide, raised a little in a glide, and beating from the shoulder with the tips a moment behind. */
const spread = (p: vec2, e: number, flap: number, beat: number) => {
  const q = vec2(abs(p.x), p.y)
  const lift = 0.1 + 0.36 * sin(flap) * beat
  const late = 0.16 + 0.5 * sin(flap - 0.9) * beat
  const feathers = wing(q, vec2(0.06, 0.02), vec2(0.45, lift), vec2(0.96, lift + late))
  let drawn = vec4(ink(vec4(0), patch(p, vec2(-0.17, -0.28), vec2(0.17, -0.28), vec2(0.06, 0), vec2(-0.06, 0)), e, WOOD, 0.3 + 0.35 * smoothstep(-0.1, -0.2, p.y)))
  drawn = vec4(ink(drawn, feathers, e, WOOD, 0.2 + 0.25 * smoothstep(0.5, 0.1, q.x) + 0.12 * sin(q.x * 46)))
  drawn = vec4(ink(drawn, ellipse(p, vec2(0, 0.01), vec2(0.1, 0.15)), e, WOOD, 0.35))

  return vec4(ink(drawn, ellipse(p, vec2(0, 0.15), vec2(0.06, 0.065)), e, RUST, 0.55))
}

export const eagle = (p: vec2, e: number, flap: number, beat: number) => vec4(spread(p, e, flap, beat))
