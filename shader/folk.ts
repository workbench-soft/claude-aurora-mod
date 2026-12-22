// The people of the flight, side on and 1 tall, feet on y 0, facing +x: the climbers roped together on their way up the
// left summit, the fishers on the river bank, and the flag the climbers plant on the top. Each answers x its shade, y its cover.
import { clamp, cos, max, min, mix, sin, smoothstep, vec2 } from 'claude-code/shader'
import { T } from './daylight'
import { BLUE, box, CREAM, DARK, ellipse, fill, GREY, limb, over, RED, RUST, STONE, thin, turned, WHITE, WOOD } from './figure'

/** A climber with a pack, a helmet and an ice axe, leaning into the slope. `g` the step in turns, `walking` 0 or 1,
 * `wave` 1 for a wave from the summit, `jacket` its material. */
export const climber = (s: vec2, e: number, g: number, walking: number, wave: number, jacket: number) => {
  const p = vec2(turned(s, vec2(0), -0.22 * walking))
  const a = g * 6.2832
  const step = sin(a) * 0.16 * walking
  const hip = vec2(0, 0.5 + 0.015 * walking * cos(a * 2))
  const footA = vec2(step, max(cos(a), 0) * 0.08 * walking)
  const footB = vec2(-step, max(-cos(a), 0) * 0.08 * walking)
  const legA = min(limb(p, hip, vec2(mix(hip, footA, 0.5) + vec2(0.06, 0)), 0.055, 0.048), limb(p, vec2(mix(hip, footA, 0.5) + vec2(0.06, 0)), footA, 0.048, 0.042))
  const legB = min(limb(p, hip, vec2(mix(hip, footB, 0.5) + vec2(0.06, 0)), 0.055, 0.048), limb(p, vec2(mix(hip, footB, 0.5) + vec2(0.06, 0)), footB, 0.048, 0.042))
  let drawn = vec2(over(vec2(0), fill(legB, e), p.y < 0.07 ? DARK : GREY, 0.15))
  drawn = vec2(over(drawn, fill(limb(p, vec2(0.03, 0.76), vec2(-0.06 - 0.5 * step, 0.55), 0.035, 0.03), e), jacket, 0.2))
  // The rope runs back from the harness to the next on the team.
  drawn = vec2(over(drawn, thin(limb(p, vec2(-0.02, 0.5), vec2(-0.48, 0.42 + 0.03 * sin(a)), 0, 0), 0.012, e), RED, 0.85))
  drawn = vec2(over(drawn, fill(legA, e), p.y < 0.07 ? DARK : GREY, 0.35))
  drawn = vec2(over(drawn, fill(box(p, vec2(-0.1, 0.69), vec2(0.06, 0.11)) - 0.02, e), RUST, 0.4))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(-0.1, 0.84), vec2(0.075, 0.03)), e), BLUE, 0.45))
  drawn = vec2(over(drawn, fill(limb(p, hip, vec2(0.03, 0.78), 0.085, 0.095), e), jacket, 0.5 + 0.25 * smoothstep(0.55, 0.78, p.y)))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(0.05, 0.9), vec2(0.058, 0.064)), e), CREAM, 0.55))
  drawn = vec2(over(drawn, fill(max(ellipse(p, vec2(0.045, 0.925), vec2(0.068, 0.052)), 0.905 - p.y), e), WHITE, 0.8))
  // The near arm: the axe as a walking stick, or raised to wave from the top.
  const hand = vec2(mix(vec2(0.15 + 0.5 * step, 0.6), vec2(0.13 + 0.06 * sin(T * 9), 1.13), wave))
  drawn = vec2(over(drawn, fill(limb(p, vec2(0.03, 0.76), hand, 0.035, 0.03), e), jacket, 0.65))
  const tip = vec2(hand + mix(vec2(0.07, -0.42), vec2(0.02, 0.32), wave))
  drawn = vec2(over(drawn, thin(limb(p, hand, tip, 0, 0), 0.014, e), STONE, 0.9))
  drawn = vec2(over(drawn, thin(limb(p, vec2(hand + vec2(-0.05, 0.03)), vec2(hand + vec2(0.07, 0.03)), 0, 0), 0.014, e), STONE, 0.7))

  return vec2(over(drawn, fill(ellipse(p, hand, vec2(0.03)), e), DARK, 0.3))
}

/** A fisher with a rod, standing, or with `sitting` 1 on a stool. `cast` runs 0 to 1 round each cast: the rod swings back and
 * flicks the float out over the water, then rests. */
export const fisher = (p: vec2, e: number, cast: number, sitting: number) => {
  const hip = vec2(0, mix(0.5, 0.32, sitting))
  const lift = hip.y - 0.5
  const back = smoothstep(0.8, 0.86, cast) * (1 - smoothstep(0.86, 0.91, cast))
  const flick = smoothstep(0.86, 0.91, cast) * (1 - smoothstep(0.91, 1, cast))
  const angle = 0.55 + 1.35 * back - 0.3 * flick + 0.04 * sin(T * 0.7)
  const hands = vec2(0.17, 0.62 + lift)
  const tip = vec2(hands + vec2(cos(angle), sin(angle)) * 1.25)
  const cork = vec2(mix(vec2(1.5, -0.08 + 0.008 * sin(T * 3)), tip, back * 0.9))
  let drawn = vec2(over(vec2(0), sitting * fill(box(p, vec2(-0.02, 0.13), vec2(0.08, 0.13)), e), WOOD, 0.45))
  const knee = vec2(mix(vec2(0.04, 0.25), vec2(0.2, 0.33), sitting))
  const foot = vec2(mix(vec2(0.05, 0), vec2(0.22, 0), sitting))
  drawn = vec2(over(drawn, fill(min(limb(p, hip, knee, 0.06, 0.05), limb(p, knee, foot, 0.05, 0.045)), e), p.y < 0.2 ? DARK : GREY, 0.3))
  drawn = vec2(over(drawn, fill(min(limb(p, vec2(hip + vec2(-0.03, 0)), vec2(-0.03, 0.25 * (1 - sitting) + 0.33 * sitting), 0.06, 0.05), limb(p, vec2(-0.03, 0.25 * (1 - sitting) + 0.33 * sitting), vec2(-0.04 + 0.2 * sitting, 0), 0.05, 0.045)), e), p.y < 0.2 ? DARK : GREY, 0.45))
  const jacket = sitting > 0.5 ? RUST : BLUE
  drawn = vec2(over(drawn, fill(limb(p, hip, vec2(0.03, 0.78 + lift), 0.09, 0.095), e), jacket, 0.5 + 0.25 * smoothstep(0.55 + lift, 0.78 + lift, p.y)))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(0.05, 0.9 + lift), vec2(0.058, 0.064)), e), CREAM, 0.55))
  drawn = vec2(over(drawn, fill(min(box(p, vec2(0.04, 0.955 + lift), vec2(0.11, 0.012)), box(p, vec2(0.04, 0.995 + lift), vec2(0.06, 0.04)) - 0.01), e), WOOD, 0.55))
  drawn = vec2(over(drawn, fill(limb(p, vec2(0.03, 0.76 + lift), hands, 0.035, 0.03), e), jacket, 0.7))
  // The rod, the line down to the float and the float itself, bobbing.
  drawn = vec2(over(drawn, thin(limb(p, vec2(hands + vec2(-0.12, -0.08)), tip, 0, 0), 0.016 - 0.009 * clamp(p.y - hands.y, 0, 1), e), WOOD, 0.2))
  drawn = vec2(over(drawn, thin(limb(p, tip, cork, 0, 0), 0.006, e), GREY, 0.95))
  drawn = vec2(over(drawn, fill(ellipse(p, cork, vec2(0.025, 0.02)), e), RED, 0.8))

  return vec2(over(drawn, fill(ellipse(p, hands, vec2(0.03)), e), CREAM, 0.5))
}

/** The climbers' flag on a cairn: `raise` takes it up the pole, and it ripples in the wind. */
export const flag = (p: vec2, e: number, raise: number) => {
  let drawn = vec2(over(vec2(0), fill(min(ellipse(p, vec2(0, 0.03), vec2(0.14, 0.05)), ellipse(p, vec2(0.04, 0.08), vec2(0.08, 0.04))), e), STONE, 0.4 + 0.3 * sin(p.x * 70)))
  drawn = vec2(over(drawn, thin(limb(p, vec2(0, 0.02), vec2(0, 1), 0, 0), 0.018, e), STONE, 0.95))
  const wave = 0.035 * sin(p.x * 11 - T * 5) * clamp(p.x / 0.55, 0, 1)
  const top = mix(0.32, 1, raise)
  const cloth = box(vec2(p.x, p.y - wave), vec2(0.29, top - 0.14), vec2(0.27, 0.14))
  const band = p.y - wave - (top - 0.14)

  return vec2(over(drawn, fill(cloth, e) * smoothstep(0, 0.05, raise), band < 0.045 && band > -0.045 ? WHITE : RED, 0.55 + 0.3 * cos(p.x * 11 - T * 5)))
}
