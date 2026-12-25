// The bear by the river, the rams and the snow leopard on the saddle, side on as in `canids`: feet on y 0, nose toward +x.
// `g` is the stride in turns. They walk: each foot lands a quarter stride after the one before, hind, fore, hind, fore.
// The ram's `graze` lowers its head to the grass, 0 up and 1 down. Each answers its color times its cover, and its cover.
// The legs of all four kinds, the wolves and the fox of `canids` too, are drawn by `beastLegs` in one place: the engine
// writes out each call, and the shader is at its packed size. So each beast is a body under its near legs and a head over them.
import { abs, dot, fract, length, min, mix, sin, smoothstep, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { CREAM, DARK, ellipse, fill, ink, GREY, legs, limb, over, STONE, WHITE, WOOD } from './figure'

/** The far pair of legs in shade, or with `near` 1 the near pair. `o` picks the kind: x a ram, y a snow leopard, z a wolf or
 *  the fox, w a bear. The fox's legs are `fox` 1: thinner. `paint` is the legs' material. The wolves trot, so their legs move
 *  in diagonal pairs and the back bobs up whole; the others walk, and their back rolls. */
export const beastLegs = (drawn: vec4, p: vec2, e: number, g: number, o: vec4, fox: number, near: number, paint: vec3) => {
  const wob = sin(g * 12.566) * dot(o, vec4(0, 0.01, 0.012, 0.012))
  const shoulder = vec2(dot(o, vec4(0.22, 0.28, 0.26, 0.3)), dot(o, vec4(0.42, 0.33, 0.45, 0.42)) + wob)
  const hip = vec2(dot(o, vec4(-0.26, -0.32, -0.3, -0.32)), dot(o, vec4(0.44, 0.35, 0.47, 0.44)) + wob * (o.z > 0.5 ? 1 : -1))
  const step = vec2(dot(o, vec4(0.1, 0.15, 0.15, 0.11)), dot(o, vec4(0.06, 0.05, 0.07, 0.05)))
  const w = vec2(dot(o, vec4(0.038, 0.06, 0.044 - 0.01 * fox, 0.088)), dot(o, vec4(0.032, 0.054, 0.044 - 0.01 * fox, 0.073)))
  const tone = near > 0.5 ? dot(o, vec4(0.35, 0.78, 0.5, 0.38)) : dot(o, vec4(0.1, 0.3, 0.18, 0.14))
  const off = (1 - near) * (o.z > 0.5 ? 0.04 : 0.05)
  const lag = o.z > 0.5 ? 0.5 : 0.25
  const feet = vec2(shoulder.x, dot(o, vec4(-0.29, -0.35, -0.34, -0.36)))

  return vec4(legs(drawn, vec2(p - vec2(off, 0)), e, g + 0.5 * (o.z > 0.5 ? near : 1 - near), lag, shoulder, hip, feet, step, w, paint, tone))
}

/** A brown bear's heavy body with a hump over the shoulders, under its near legs. */
export const bearBody = (drawn: vec4, p: vec2, e: number, g: number) => {
  const roll = 0.012 * sin(g * 12.566)
  const fur = 0.3 + 0.4 * smoothstep(0.35, 0.85, p.y) + 0.06 * sin(p.x * 40) * sin(p.y * 33)
  const trunk = min(ellipse(p, vec2(-0.02, 0.56), vec2(0.45, 0.24)), min(ellipse(p, vec2(0.2, 0.7 + roll), vec2(0.22, 0.17)), ellipse(p, vec2(-0.32, 0.58 - roll), vec2(0.2, 0.22))))

  return vec4(ink(drawn, trunk, e, WOOD, fur))
}

/** The bear's low broad head with round ears, over its near legs. */
export const bearHead = (drawn: vec4, p: vec2, e: number, g: number) => {
  const fur = 0.3 + 0.4 * smoothstep(0.35, 0.85, p.y) + 0.06 * sin(p.x * 40) * sin(p.y * 33)
  // The head hangs low and swings a little with each step.
  const head = vec2(0.6, 0.5 + 0.02 * sin(g * 6.2832))
  let out = vec4(ink(drawn, limb(p, vec2(0.36, 0.62), head, 0.19, 0.13), e, WOOD, fur))
  const skull = min(ellipse(p, head, vec2(0.14, 0.125)), min(limb(p, vec2(head + vec2(0.07, -0.03)), vec2(head + vec2(0.2, -0.075)), 0.07, 0.05), ellipse(p, vec2(head + vec2(-0.05, 0.12)), vec2(0.045))))
  out = vec4(ink(out, skull, e, WOOD, 0.42 + 0.3 * smoothstep(head.x + 0.05, head.x + 0.22, p.x)))

  return vec4(ink(out, ellipse(p, vec2(head + vec2(0.225, -0.07)), vec2(0.03, 0.026)), e, DARK, 0))
}

/** A mountain ram's stocky tan body with a pale rump and belly, under its dark slim near legs. */
export const ramBody = (drawn: vec4, p: vec2, e: number) => {
  const trunk = min(ellipse(p, vec2(-0.03, 0.58), vec2(0.36, 0.18)), min(ellipse(p, vec2(0.2, 0.6), vec2(0.18, 0.2)), ellipse(p, vec2(-0.27, 0.59), vec2(0.16, 0.185))))
  const pale = smoothstep(0.5, 0.42, p.y) + smoothstep(-0.32, -0.42, p.x)

  return vec4(ink(drawn, trunk, e, pale > 0.6 ? WHITE : CREAM, pale > 0.6 ? 0.45 : 0.15 + 0.4 * smoothstep(0.78, 0.5, p.y) + 0.05 * sin(p.x * 50) * sin(p.y * 44)))
}

/** The ram's neck and head, with heavy ridged horns that sweep back in a curl, over its near legs. */
export const ramHead = (drawn: vec4, p: vec2, e: number, graze: number) => {
  // The neck and head: up to look round, or down to the grass.
  const head = vec2(mix(vec2(0.47, 0.84), vec2(0.5, 0.16), graze))
  const nose = vec2(head + mix(vec2(0.12, -0.075), vec2(0.06, -0.11), graze))
  let out = vec4(ink(drawn, limb(p, vec2(0.3, 0.64), head, 0.1, 0.06), e, CREAM, 0.25))
  out = vec4(ink(out, min(ellipse(p, head, vec2(0.075, 0.062)), limb(p, head, nose, 0.052, 0.032)), e, CREAM, 0.3 + 0.4 * smoothstep(0.03, 0.14, length(vec2(p - head)))))
  // The horn curls back from the crown, down behind the ear and forward again: three quarters of a ring, ridged.
  const ring = vec2(head + vec2(-0.1, 0))
  const round = vec2(p - ring)
  const horn = abs(length(round) - 0.11) - 0.045 * smoothstep(-0.2, 0.12, round.y + 0.3 * round.x)
  const open = round.x > 0.03 && round.y < 0.02 ? 1 : 0

  return vec4(over(out, fill(horn, e) * (1 - open), GREY, 0.45 + 0.4 * sin((round.x - round.y) * 90)))
}

/** A snow leopard's long low body, under its short thick near legs: smoky grey with pale underparts and soft dark rosettes,
 *  its head and its tail as long as its body. */
export const leopardBody = (drawn: vec4, p: vec2, e: number, g: number) => {
  const slink = 0.01 * sin(g * 12.566)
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
  const out = vec4(ink(drawn, coat, e, vec3(mix(STONE, WHITE, step(0.5, under))), under > 0.5 ? 0.6 : 0.62 + 0.3 * smoothstep(0.6, 0.35, p.y)))
  // Rosettes: soft dark rings on a grid, each a little off its place. They fade out where they are too small to draw.
  const q = vec2(p * 13)
  const cell = vec2(fract(q) - vec2(0.5))
  const r = length(vec2(cell + 0.2 * vec2(sin((q.y - fract(q.y)) * 1.7), sin((q.x - fract(q.x)) * 2.3))))
  const spot = smoothstep(0.36, 0.27, r) * smoothstep(0.06, 0.16, r) * fill(coat + 0.025, e) * (1 - under) * smoothstep(0.09, 0.03, e)

  return vec4(over(out, spot * 0.75, GREY, 0.25))
}

/** The leopard's eye, over its near legs. */
export const leopardHead = (drawn: vec4, p: vec2, e: number, g: number) =>
  vec4(ink(drawn, ellipse(p, vec2(vec2(0.52, 0.5 + 0.01 * sin(g * 12.566)) + vec2(0.135, -0.03)), vec2(0.016, 0.014)), e, DARK, 0.1))
