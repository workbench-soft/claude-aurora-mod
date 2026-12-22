// The wolves and the fox, side on: `p` with the feet on y 0 and the nose toward +x, the body about 1 long, `e` a pixel's blur.
// `g` is the stride in turns. They trot: the legs move in diagonal pairs and the back bobs twice a stride.
// Each answers x its shade, y its cover.
import { min, sin, smoothstep, vec2 } from 'claude-code/shader'
import { DARK, ellipse, ink, GREY, legs, limb, RUST, WHITE } from './figure'

/** A wolf, or with `fox` 1 a fox: red, with a white chest, black socks, big ears and a long brush tipped white. */
export const canid = (at: vec2, e: number, g: number, fox: number) => {
  // The fox stands lower and slimmer: the same body, squashed.
  const p = vec2(fox > 0.5 ? vec2(at.x * 0.94, at.y / 0.76) : at)
  const bob = 0.012 * sin(g * 12.566)
  const coat = fox > 0.5 ? RUST : GREY
  const sock = fox > 0.5 ? DARK : GREY
  const w = fox > 0.5 ? 0.034 : 0.044
  const shoulder = vec2(0.26, 0.45 + bob)
  const hip = vec2(-0.3, 0.47 + bob)
  let drawn = vec2(0)
  // Only the fox's lower legs are black.
  const leg = p.y > 0.24 ? coat : sock
  // The far legs, in shade.
  drawn = vec2(legs(drawn, vec2(p - vec2(0.04, 0)), e, g, 0.5, shoulder, hip, vec2(0.26, -0.34), vec2(0.15, 0.07), vec2(w), vec2(leg, 0.18)))
  // The tail: the wolf's hangs behind its hocks, the fox's brush streams out level. Both sway with the stride.
  const sway = 0.035 * sin(g * 6.2832)
  const root = vec2(-0.43, 0.57 + bob)
  const mid = vec2(fox > 0.5 ? vec2(-0.7, 0.5 + sway) : vec2(-0.57, 0.4 + sway))
  const tip = vec2(fox > 0.5 ? vec2(-0.98, 0.47 + sway * 1.6) : vec2(-0.64, 0.2 + sway * 1.6))
  const brush = fox > 0.5 ? 0.095 : 0.07
  const tail = min(limb(p, root, mid, 0.05, brush), limb(p, mid, tip, brush, 0.035))
  drawn = vec2(ink(drawn, tail, e, fox > 0.5 && p.x < -0.86 ? WHITE : coat, 0.4 + 0.25 * smoothstep(0.3, 0.6, p.y)))
  // The body: a deep chest, a tucked belly and the haunch, dark along the back and pale underneath.
  const trunk = min(ellipse(p, vec2(-0.03, 0.55 + bob), vec2(0.36, 0.115)), min(ellipse(p, vec2(0.22, 0.54 + bob), vec2(0.17, 0.155)), ellipse(p, vec2(-0.29, 0.56 + bob), vec2(0.15, 0.14))))
  const under = smoothstep(0.62, 0.44, p.y)
  drawn = vec2(ink(drawn, trunk, e, fox > 0.5 && under > 0.6 && p.x > 0.05 ? WHITE : coat, 0.2 + 0.5 * under))
  drawn = vec2(legs(drawn, p, e, g + 0.5, 0.5, shoulder, hip, vec2(0.26, -0.34), vec2(0.15, 0.07), vec2(w), vec2(leg, 0.5)))
  // The neck runs forward, not up: the head is carried level with the back.
  const head = vec2(0.58, 0.63 + bob * 0.5)
  const neck = limb(p, vec2(0.3, 0.6 + bob), head, 0.115, 0.075)
  drawn = vec2(ink(drawn, neck, e, fox > 0.5 && p.y < head.y - 0.06 ? WHITE : coat, 0.42 + 0.3 * smoothstep(head.y, head.y - 0.12, p.y)))
  const nose = vec2(head + vec2(0.21, -0.055))
  const skull = min(ellipse(p, head, vec2(0.095, 0.078)), limb(p, vec2(head + vec2(0.05, -0.015)), nose, 0.05, 0.026))
  drawn = vec2(ink(drawn, skull, e, coat, 0.5 + 0.35 * smoothstep(head.y + 0.02, head.y - 0.06, p.y)))
  const tall = fox > 0.5 ? 0.17 : 0.12
  const ears = min(limb(p, vec2(head + vec2(-0.05, 0.045)), vec2(head + vec2(-0.085, tall)), 0.034, 0.004), limb(p, vec2(head + vec2(-0.005, 0.055)), vec2(head + vec2(-0.02, tall + 0.01)), 0.034, 0.004))
  drawn = vec2(ink(drawn, ears, e, fox > 0.5 ? DARK : coat, 0.3))
  return vec2(ink(drawn, ellipse(p, nose, vec2(0.022, 0.019)), e, DARK, 0))

}
