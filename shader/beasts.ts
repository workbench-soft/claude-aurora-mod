// The bear by the river, the ram and the snow leopard on the summits, side on as in `canids`: feet on y 0, nose toward +x.
// `g` is the stride in turns. The ram's `graze` lowers its head to the grass, 0 up and 1 down. Each answers x its shade, y its cover.
import { abs, fract, length, min, mix, sin, smoothstep, vec2 } from 'claude-code/shader'
import { leg } from './canids'
import { CREAM, DARK, ellipse, fill, GREY, limb, over, STONE, WHITE, WOOD } from './figure'

/** A brown bear: a heavy body with a hump over the shoulders, a broad head, round ears and thick legs. */
export const bear = (p: vec2, e: number, g: number) => {
  const bob = 0.015 * sin(g * 12.566)
  const front = vec2(0.3, 0.44 + bob)
  const hind = vec2(-0.3, 0.46 + bob)
  const fur = 0.3 + 0.35 * smoothstep(0.45, 0.9, p.y)
  let drawn = vec2(over(vec2(0), fill(leg(p, front, 0.085, g + 0.5, 0.12, 0.2), e), WOOD, 0.15))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.085, g, 0.12, -0.6), e), WOOD, 0.15))
  const body = min(ellipse(p, vec2(0, 0.6 + bob), vec2(0.46, 0.25)), min(ellipse(p, vec2(0.2, 0.8 + bob), vec2(0.2, 0.12)), ellipse(p, vec2(-0.32, 0.62 + bob), vec2(0.18, 0.2))))
  drawn = vec2(over(drawn, fill(body, e), WOOD, fur))
  drawn = vec2(over(drawn, fill(leg(p, front, 0.09, g, 0.12, 0.2), e), WOOD, 0.35))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.09, g + 0.5, 0.12, -0.6), e), WOOD, 0.35))
  const head = vec2(0.56, 0.66 + bob)
  const skull = min(ellipse(p, head, vec2(0.14, 0.12)), limb(p, vec2(head + vec2(0.06, -0.03)), vec2(head + vec2(0.2, -0.06)), 0.06, 0.045))
  drawn = vec2(over(drawn, fill(min(skull, ellipse(p, vec2(head + vec2(-0.04, 0.12)), vec2(0.045))), e), WOOD, 0.45))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.2, -0.06)), vec2(0.03)), e), DARK, 0))

  return vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.05, 0.03)), vec2(0.016)), e), DARK, 0))
}

/** A wild ram: a woolly body, thin dark legs, a grey face and horns that curl round in a ring. */
export const ram = (p: vec2, e: number, g: number, graze: number) => {
  const front = vec2(0.24, 0.42)
  const hind = vec2(-0.24, 0.44)
  let drawn = vec2(over(vec2(0), fill(leg(p, front, 0.035, g + 0.5, 0.1, 0.3), e), DARK, 0.3))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.035, g, 0.1, -1), e), DARK, 0.3))
  // The wool: a lumpy edge and a curly grain.
  const curl = sin(p.x * 62) * sin(p.y * 57)
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(0, 0.57), vec2(0.36, 0.17)) + 0.012 * curl, e), CREAM, 0.55 + 0.2 * curl + 0.2 * smoothstep(0.5, 0.7, p.y)))
  drawn = vec2(over(drawn, fill(leg(p, front, 0.04, g, 0.1, 0.3), e), DARK, 0.6))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.04, g + 0.5, 0.1, -1), e), DARK, 0.6))
  const head = vec2(mix(vec2(0.46, 0.78), vec2(0.5, 0.2), graze))
  const nose = vec2(head + mix(vec2(0.11, -0.04), vec2(0.04, -0.1), graze))
  drawn = vec2(over(drawn, fill(limb(p, vec2(0.28, 0.6), head, 0.085, 0.06), e), CREAM, 0.45))
  drawn = vec2(over(drawn, fill(min(ellipse(p, head, vec2(0.075, 0.06)), limb(p, head, nose, 0.05, 0.03)), e), GREY, 0.6))
  // The horn curls back from the crown and round under the ear.
  const ring = vec2(head + mix(vec2(-0.04, 0.02), vec2(-0.02, 0.05), graze))
  const horn = abs(length(vec2(p - ring)) - 0.055) - 0.024
  drawn = vec2(over(drawn, fill(horn, e), STONE, 0.75 + 0.2 * sin((p.x + p.y) * 140)))

  return vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.02, 0.02)), vec2(0.012)), e), DARK, 0))
}

/** A snow leopard: long and low, smoky white with dark rosettes, and a tail nearly as long as its body. */
export const leopard = (p: vec2, e: number, g: number) => {
  const front = vec2(0.28, 0.36)
  const hind = vec2(-0.3, 0.38)
  const sway = 0.06 * sin(g * 3.1416)
  let drawn = vec2(over(vec2(0), fill(leg(p, front, 0.05, g + 0.5, 0.14, 0.3), e), WHITE, 0.4))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.05, g, 0.14, -1), e), WHITE, 0.4))
  const t1 = vec2(-0.72, 0.34)
  const t2 = vec2(-0.98, 0.42 + sway)
  const tail = min(limb(p, vec2(-0.4, 0.5), t1, 0.07, 0.065), min(limb(p, t1, t2, 0.065, 0.07), limb(p, t2, vec2(-1.06, 0.56 + sway * 1.5), 0.07, 0.06)))
  const body = min(ellipse(p, vec2(0, 0.46), vec2(0.42, 0.14)), min(ellipse(p, vec2(0.24, 0.47), vec2(0.14, 0.14)), ellipse(p, vec2(-0.3, 0.5), vec2(0.14, 0.15))))
  const head = vec2(0.5, 0.56)
  const skull = min(ellipse(p, head, vec2(0.095, 0.085)), min(ellipse(p, vec2(head + vec2(0.08, -0.03)), vec2(0.05, 0.04)), ellipse(p, vec2(head + vec2(-0.03, 0.08)), vec2(0.025))))
  const coat = min(min(tail, body), skull)
  drawn = vec2(over(drawn, fill(coat, e), WHITE, 0.55 + 0.15 * smoothstep(0.5, 0.38, p.y)))
  // Rosettes: dark rings on a grid that each sit a little off it.
  const q = vec2(p * 15)
  const cell = vec2(q - vec2(0.5) - (q - fract(q)))
  const r = length(vec2(cell + 0.18 * vec2(sin(q.y - fract(q.y)), sin(q.x - fract(q.x)))))
  const spot = smoothstep(0.34, 0.27, r) * smoothstep(0.08, 0.15, r) * fill(coat + 0.02, e)
  drawn = vec2(over(drawn, spot, GREY, 0.15))
  drawn = vec2(over(drawn, fill(leg(p, front, 0.055, g, 0.14, 0.3), e), WHITE, 0.7))
  drawn = vec2(over(drawn, fill(leg(p, hind, 0.055, g + 0.5, 0.14, -1), e), WHITE, 0.7))

  return vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.04, 0.015)), vec2(0.014)), e), DARK, 0.2))
}
