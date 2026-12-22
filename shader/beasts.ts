// The bear by the river, the rams and the snow leopard on the saddle, side on as in `canids`: feet on y 0, nose toward +x.
// `g` is the stride in turns. They walk: each foot lands a quarter stride after the one before, hind, fore, hind, fore.
// The ram's `graze` lowers its head to the grass, 0 up and 1 down. Each answers x its shade, y its cover.
import { abs, fract, length, min, mix, sin, smoothstep, vec2 } from 'claude-code/shader'
import { CREAM, DARK, ellipse, fill, ink, GREY, legs, limb, over, STONE, WHITE, WOOD } from './figure'

/** A brown bear: a heavy body with a hump over the shoulders, a low broad head, round ears and short thick legs. */
export const bear = (p: vec2, e: number, g: number) => {
  const roll = 0.012 * sin(g * 12.566)
  const shoulder = vec2(0.3, 0.42 + roll)
  const hip = vec2(-0.32, 0.44 - roll)
  const fur = 0.3 + 0.4 * smoothstep(0.35, 0.85, p.y) + 0.06 * sin(p.x * 40) * sin(p.y * 33)
  let drawn = vec2(0)
  drawn = vec2(legs(drawn, vec2(p - vec2(0.05, 0)), e, g + 0.5, 0.25, shoulder, hip, vec2(0.3, -0.36), vec2(0.11, 0.05), vec2(0.088, 0.073), vec2(WOOD, 0.14)))
  const trunk = min(ellipse(p, vec2(-0.02, 0.56), vec2(0.45, 0.24)), min(ellipse(p, vec2(0.2, 0.7 + roll), vec2(0.22, 0.17)), ellipse(p, vec2(-0.32, 0.58 - roll), vec2(0.2, 0.22))))
  drawn = vec2(ink(drawn, trunk, e, WOOD, fur))
  drawn = vec2(legs(drawn, p, e, g, 0.25, shoulder, hip, vec2(0.3, -0.36), vec2(0.11, 0.05), vec2(0.088, 0.073), vec2(WOOD, 0.38)))
  // The head hangs low and swings a little with each step.
  const head = vec2(0.6, 0.5 + 0.02 * sin(g * 6.2832))
  drawn = vec2(ink(drawn, limb(p, vec2(0.36, 0.62), head, 0.19, 0.13), e, WOOD, fur))
  const skull = min(ellipse(p, head, vec2(0.14, 0.125)), min(limb(p, vec2(head + vec2(0.07, -0.03)), vec2(head + vec2(0.2, -0.075)), 0.07, 0.05), ellipse(p, vec2(head + vec2(-0.05, 0.12)), vec2(0.045))))
  drawn = vec2(ink(drawn, skull, e, WOOD, 0.42 + 0.3 * smoothstep(head.x + 0.05, head.x + 0.22, p.x)))
  return vec2(ink(drawn, ellipse(p, vec2(head + vec2(0.225, -0.07)), vec2(0.03, 0.026)), e, DARK, 0))

}

/** A mountain ram: a stocky tan body with a pale rump and belly, dark slim legs, and heavy ridged horns that sweep back in a curl. */
export const ram = (p: vec2, e: number, g: number, graze: number) => {
  const shoulder = vec2(0.22, 0.42)
  const hip = vec2(-0.26, 0.44)
  let drawn = vec2(0)
  drawn = vec2(legs(drawn, vec2(p - vec2(0.05, 0)), e, g + 0.5, 0.25, shoulder, hip, vec2(0.22, -0.29), vec2(0.1, 0.06), vec2(0.038, 0.032), vec2(WOOD, 0.1)))
  const trunk = min(ellipse(p, vec2(-0.03, 0.58), vec2(0.36, 0.18)), min(ellipse(p, vec2(0.2, 0.6), vec2(0.18, 0.2)), ellipse(p, vec2(-0.27, 0.59), vec2(0.16, 0.185))))
  const pale = smoothstep(0.5, 0.42, p.y) + smoothstep(-0.32, -0.42, p.x)
  drawn = vec2(ink(drawn, trunk, e, pale > 0.6 ? WHITE : CREAM, pale > 0.6 ? 0.45 : 0.15 + 0.4 * smoothstep(0.78, 0.5, p.y) + 0.05 * sin(p.x * 50) * sin(p.y * 44)))
  drawn = vec2(legs(drawn, p, e, g, 0.25, shoulder, hip, vec2(0.22, -0.29), vec2(0.1, 0.06), vec2(0.038, 0.032), vec2(WOOD, 0.35)))
  // The neck and head: up to look round, or down to the grass.
  const head = vec2(mix(vec2(0.47, 0.84), vec2(0.5, 0.16), graze))
  const nose = vec2(head + mix(vec2(0.12, -0.075), vec2(0.06, -0.11), graze))
  drawn = vec2(ink(drawn, limb(p, vec2(0.3, 0.64), head, 0.1, 0.06), e, CREAM, 0.25))
  drawn = vec2(ink(drawn, min(ellipse(p, head, vec2(0.075, 0.062)), limb(p, head, nose, 0.052, 0.032)), e, CREAM, 0.3 + 0.4 * smoothstep(0.03, 0.14, length(vec2(p - head)))))
  // The horn curls back from the crown, down behind the ear and forward again: three quarters of a ring, ridged.
  const ring = vec2(head + vec2(-0.1, 0))
  const round = vec2(p - ring)
  const horn = abs(length(round) - 0.11) - 0.045 * smoothstep(-0.2, 0.12, round.y + 0.3 * round.x)
  const open = round.x > 0.03 && round.y < 0.02 ? 1 : 0
  return vec2(over(drawn, fill(horn, e) * (1 - open), GREY, 0.45 + 0.4 * sin((round.x - round.y) * 90)))

}

/** A snow leopard: long and low on short thick legs, smoky grey with pale underparts and soft dark rosettes, its tail as long as its body. */
export const leopard = (p: vec2, e: number, g: number) => {
  const slink = 0.01 * sin(g * 12.566)
  const shoulder = vec2(0.28, 0.33 + slink)
  const hip = vec2(-0.32, 0.35 - slink)
  let drawn = vec2(0)
  drawn = vec2(legs(drawn, vec2(p - vec2(0.05, 0)), e, g + 0.5, 0.25, shoulder, hip, vec2(0.28, -0.35), vec2(0.15, 0.05), vec2(0.06, 0.054), vec2(STONE, 0.3)))
  // The tail trails low, then curls up at its tip, swaying as it walks.
  const sway = 0.05 * sin(g * 3.1416)
  const t1 = vec2(-0.72, 0.3 + sway * 0.5)
  const t2 = vec2(-1, 0.25 + sway)
  const tail = min(limb(p, vec2(-0.44, 0.42), t1, 0.07, 0.068), min(limb(p, t1, t2, 0.068, 0.07), limb(p, t2, vec2(-1.17, 0.38 + sway * 1.6), 0.07, 0.058)))
  const trunk = min(ellipse(p, vec2(-0.02, 0.43), vec2(0.43, 0.125)), min(ellipse(p, vec2(0.25, 0.43 + slink), vec2(0.16, 0.15)), ellipse(p, vec2(-0.31, 0.45 - slink), vec2(0.17, 0.155))))
  const head = vec2(0.52, 0.5 + slink)
  const skull = min(min(limb(p, vec2(0.33, 0.47), head, 0.12, 0.09), ellipse(p, head, vec2(0.1, 0.09))), min(ellipse(p, vec2(head + vec2(0.085, -0.03)), vec2(0.055, 0.045)), ellipse(p, vec2(head + vec2(-0.035, 0.085)), vec2(0.03))))
  const coat = min(min(tail, trunk), skull)
  const under = smoothstep(0.42, 0.3, p.y) * smoothstep(-0.5, -0.4, p.x)
  drawn = vec2(ink(drawn, coat, e, under > 0.5 ? WHITE : STONE, under > 0.5 ? 0.6 : 0.62 + 0.3 * smoothstep(0.6, 0.35, p.y)))
  // Rosettes: soft dark rings on a grid, each a little off its place. They fade out where they are too small to draw.
  const q = vec2(p * 13)
  const cell = vec2(fract(q) - vec2(0.5))
  const r = length(vec2(cell + 0.2 * vec2(sin((q.y - fract(q.y)) * 1.7), sin((q.x - fract(q.x)) * 2.3))))
  const spot = smoothstep(0.36, 0.27, r) * smoothstep(0.06, 0.16, r) * fill(coat + 0.025, e) * (1 - under) * smoothstep(0.09, 0.03, e)
  drawn = vec2(over(drawn, spot * 0.75, GREY, 0.25))
  drawn = vec2(legs(drawn, p, e, g, 0.25, shoulder, hip, vec2(0.28, -0.35), vec2(0.15, 0.05), vec2(0.06, 0.054), vec2(STONE, 0.78)))
  return vec2(ink(drawn, ellipse(p, vec2(head + vec2(0.135, -0.03)), vec2(0.016, 0.014)), e, DARK, 0.1))

}
