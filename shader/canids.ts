// The wolves and the fox, side on: `p` with the feet on y 0 and the nose toward +x, a body about 1 long, `e` a pixel's blur.
// `g` is the stride, in turns: the legs trot in diagonal pairs and the back bobs twice a stride. Each answers x its shade, y its cover.
import { max, min, mix, sin, cos, smoothstep, vec2 } from 'claude-code/shader'
import { DARK, ellipse, fill, GREY, limb, over, RUST, WHITE } from './figure'

/** One leg from the hip, as long as the hip is high, down to the foot. It swings `stride` each way and lifts the foot as it comes forward. */
export const leg = (p: vec2, hip: vec2, w: number, phase: number, stride: number, bend: number) => {
  const a = phase * 6.2832
  const foot = vec2(hip.x + sin(a) * stride, max(cos(a), 0) * stride * 0.45)
  const knee = vec2(mix(hip, foot, 0.5) + vec2(bend * hip.y * 0.14, 0))

  return min(limb(p, hip, knee, w, w * 0.75), limb(p, knee, foot, w * 0.75, w * 0.5))
}

/** A wolf, or with `fox` 1 a fox: smaller, red, with a white chest, black socks and a long brush tipped white. */
export const canid = (p: vec2, e: number, g: number, fox: number) => {
  const bob = 0.02 * sin(g * 12.566)
  const coat = fox > 0.5 ? RUST : GREY
  const socks = fox > 0.5 ? DARK : GREY
  const lift = fox > 0.5 ? 0.92 : 1
  const w = fox > 0.5 ? 0.04 : 0.05
  const front = vec2(0.27, 0.5 * lift + bob)
  const hind = vec2(-0.28, 0.52 * lift + bob)
  let drawn = vec2(0)
  // The far legs first, in shadow.
  drawn = vec2(over(drawn, fill(leg(p, front, w, g + 0.5, 0.17, 0.3), e), socks, 0.2))
  drawn = vec2(over(drawn, fill(leg(p, hind, w, g, 0.17, -1), e), socks, 0.2))
  // The tail: the wolf's hangs, the fox's brush streams out behind. Both sway with the stride.
  const sway = 0.04 * sin(g * 6.2832)
  const t0 = vec2(-0.36, 0.62 * lift + bob)
  const t1 = vec2(fox > 0.5 ? vec2(-0.62, 0.55 + sway) : vec2(-0.55, 0.47 + sway))
  const t2 = vec2(fox > 0.5 ? vec2(-0.88, 0.52 + sway * 1.5) : vec2(-0.6, 0.32 + sway * 1.5))
  const tail = min(limb(p, t0, t1, 0.05, fox > 0.5 ? 0.085 : 0.065), limb(p, t1, t2, fox > 0.5 ? 0.085 : 0.065, 0.03))
  drawn = vec2(over(drawn, fill(tail, e), fox > 0.5 && p.x < -0.78 ? WHITE : coat, 0.45 + 0.2 * smoothstep(0.3, 0.6, p.y)))
  // The body: ribs, chest and haunch, darker along the back and paler under the belly.
  const body = min(ellipse(p, vec2(-0.02, 0.6 * lift + bob), vec2(0.36, 0.13)), min(ellipse(p, vec2(0.24, 0.62 * lift + bob), vec2(0.16, 0.15)), ellipse(p, vec2(-0.27, 0.62 * lift + bob), vec2(0.13, 0.14))))
  const belly = smoothstep(0.66 * lift, 0.5 * lift, p.y)
  drawn = vec2(over(drawn, fill(body, e), fox > 0.5 && p.x > 0.2 && belly > 0.5 ? WHITE : coat, 0.3 + 0.55 * belly))
  drawn = vec2(over(drawn, fill(leg(p, front, w, g, 0.17, 0.3), e), socks, 0.6))
  drawn = vec2(over(drawn, fill(leg(p, hind, w, g + 0.5, 0.17, -1), e), socks, 0.6))
  // The neck, the head with its muzzle and nose, and two ears pricked up.
  const head = vec2(0.47, 0.82 * lift + bob)
  const neck = limb(p, vec2(0.28, 0.66 * lift + bob), head, 0.09, 0.07)
  drawn = vec2(over(drawn, fill(neck, e), fox > 0.5 && p.y < head.y - 0.05 ? WHITE : coat, 0.5))
  const skull = min(ellipse(p, head, vec2(0.1, 0.075)), limb(p, vec2(head + vec2(0.05, -0.02)), vec2(head + vec2(0.19, -0.06)), 0.045, 0.026))
  drawn = vec2(over(drawn, fill(skull, e), coat, 0.55 + 0.3 * smoothstep(head.y + 0.02, head.y - 0.05, p.y)))
  const ears = min(limb(p, vec2(head + vec2(-0.03, 0.05)), vec2(head + vec2(-0.05, 0.16)), 0.03, 0.004), limb(p, vec2(head + vec2(0.01, 0.05)), vec2(head + vec2(0.01, 0.15)), 0.03, 0.004))
  drawn = vec2(over(drawn, fill(ears, e), fox > 0.5 ? DARK : coat, 0.3))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.195, -0.058)), vec2(0.02)), e), DARK, 0))

  return vec2(over(drawn, fill(ellipse(p, vec2(head + vec2(0.04, 0.015)), vec2(0.013)), e), DARK, 0.1))
}
