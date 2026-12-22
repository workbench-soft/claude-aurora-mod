// A golden eagle seen from below as it passes, wings spread about 1 across: x along its flight with the head toward +x,
// y across its wings. `flap` is the wingbeat in radians and `beat` how hard it beats, 0 for a glide. It answers x its shade, y its cover.
import { abs, cos, min, sin, smoothstep, vec2 } from 'claude-code/shader'
import { CREAM, ellipse, fill, limb, over, patch, RUST, WOOD } from './figure'

/** One wing, out to `span` on the side `up` (1 the far wing, -1 the near one), its tip raised by `lift`, ending in five fingers. */
const wing = (p: vec2, span: number, up: number, lift: number) => {
  const tipY = up * span + lift
  const front = vec2(0.05, tipY - up * 0.07)
  const back = vec2(-0.13, tipY - up * 0.04)
  const a = vec2(0.08, up * 0.03)
  const b = vec2(-0.1, up * 0.03)
  const blade = up > 0 ? patch(p, b, a, front, back) : patch(p, a, b, back, front)
  let d = min(blade, ellipse(p, vec2(-0.02, up * span * 0.42 + lift * 0.4), vec2(0.13, span * 0.42)))
  for (let k = 0; k < 5; k += 1) {
    const x = 0.04 - k * 0.04
    d = min(d, limb(p, vec2(x, tipY - up * 0.06), vec2(x - 0.025 + k * 0.004, tipY + up * (0.05 - k * 0.006)), 0.017, 0.006))
  }

  return d
}

export const eagle = (p: vec2, e: number, flap: number, beat: number) => {
  const lift = 0.16 * sin(flap) * beat
  const span = 0.5 - 0.1 * abs(sin(flap)) * beat
  let drawn = vec2(over(vec2(0), fill(wing(p, span * 0.86, 1, lift), e), WOOD, 0.18))
  drawn = vec2(over(drawn, fill(patch(p, vec2(-0.16, -0.035), vec2(-0.16, 0.035), vec2(-0.37, 0.09), vec2(-0.37, -0.09)), e), WOOD, p.x < -0.3 ? 0.2 : 0.45))
  // The near wing: paler coverts along its leading edge, dark flight feathers behind.
  const near = wing(p, span, -1, lift)
  drawn = vec2(over(drawn, fill(near, e), WOOD, 0.3 + 0.25 * smoothstep(-0.02, 0.06, p.x) * smoothstep(-span, -0.1, p.y)))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(0, 0), vec2(0.2, 0.058)), e), WOOD, 0.35 + 0.15 * cos(p.x * 9)))
  drawn = vec2(over(drawn, fill(ellipse(p, vec2(0.22, 0.012), vec2(0.066, 0.046)), e), RUST, 0.55))

  return vec2(over(drawn, fill(limb(p, vec2(0.27, 0.01), vec2(0.315, -0.006), 0.021, 0.008), e), CREAM, 0.95))
}
