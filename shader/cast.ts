// Where each figure of `roster` is this frame, which way it goes, its size, its kind and its pose. `crowd` draws each as one card.
// Each figure finds the shore once and reads the ground under it once: the terrain is the costliest sum in the shader.
// The beasts' strides follow the ground they cover, so their feet don't slide, and they tip with the slope under them.
import { abs, clamp, cos, floor, fract, length, max, min, sin, smoothstep, step, still, vec2, vec3, vec4 } from 'claude-code/shader'
import { sail, sailing } from './boats'
import { T } from './daylight'
import { AHEAD, EYE, RIGHT } from './flight'
import { CLIMBED, CLIMBING, climbAt, FLAG, HUT, SUMMIT } from './places'
import { farBank, shoreAt, shoreOf } from './roster'
import { COLD } from './seasons'
import { BRIGHT, SKYBLUE } from './figure'
import { heightsAt } from './heights'
import { midline, WATER } from './terrain'

/** Figure `i`: where it stands, its heading over the ground, its size, its kind, four numbers for its pose, and whether it is out. */
export const cast = (i: number) => {
  const want = vec4(shoreOf(i))
  const shore = vec2(want.z > 0.5 ? vec2(shoreAt(want.x, want.y) + vec2(0, want.y * want.w)) : vec2(0))
  // `xz` and `lift` for a figure on the ground; `air` for one that is not, as boats and eagles.
  let xz = vec2(0)
  let lift = 0
  let air = vec3(0)
  let flies = false
  let dir = vec2(1, 0)
  let scale = 0.055
  let kind = 0
  let pose = vec4(0)
  let hide = false
  let beast = 0
  if (i < 2.5) {
    const s = vec4(sail(i))
    air = vec3(s.xyz)
    flies = true
    dir = vec2(sailing(i, s.w))
    scale = 0.2
    hide = COLD > 0.98
  } else if (i < 3.5) {
    // Now and then the eagle sweeps across close in front of the drone, beating its wings, then gliding.
    const n = floor((T + 20) / 75)
    const u = (fract((T + 20) / 75) * 75) / 7
    const way = n - 2 * floor(n / 2) < 0.5 ? 1 : -1
    air = vec3(EYE + AHEAD * (0.8 + 0.15 * u) + RIGHT * (way * (u * 2.6 - 1.3)) + vec3(0, 0.1 - 0.12 * u + 0.02 * sin(u * 7), 0))
    flies = true
    dir = vec2(RIGHT.xz * way)
    scale = 0.15
    kind = 1
    pose = vec4(T * 7.5, smoothstep(0.6, 0.35, u), 0, 0)
    hide = u > 1 || still > 0.5
  } else if (i < 4.5) {
    // The other circles high over the left summit, with a few wingbeats every 11 seconds.
    const a = T * 0.09
    const f = fract(T / 11)
    air = vec3(SUMMIT.x + 1.1 * cos(a), 4.7 + 0.15 * sin(a * 2), SUMMIT.y + 1.1 * sin(a))
    flies = true
    dir = vec2(-sin(a), cos(a))
    scale = 0.15
    kind = 1
    pose = vec4(T * 7.5, smoothstep(0.75, 0.8, f) * (1 - smoothstep(0.9, 0.95, f)), 0, 0)
  } else if (i < 7.5) {
    // Three rams on the meadow west of the lake's far shore: each walks eight seconds of every fourteen, then stops and grazes.
    // The beasts stand on the far shore, the nearest dry land the camera at home sees, and are drawn large enough to show from there.
    const k = i - 5
    const c = (T + k * 5) / 14
    const f = fract(c) * 14
    const a = (floor(c) * 8 + min(f, 8)) * 0.075 + k * 2.1
    xz = vec2(-5.2 + (k - 1) * 0.55 + 0.6 * sin(a), 0)
    xz = vec2(xz.x, farBank(xz.x, 0.3 + 0.12 * k))
    dir = vec2(cos(a), 0)
    scale = 0.11
    kind = 2
    beast = 1
    pose = vec4((dir.x < 0 ? -1 : 1) * xz.x * 44, smoothstep(8, 9, f) * (1 - smoothstep(13, 14, f)), 0, 0)
  } else if (i < 8.5) {
    // The snow leopard prowls the rocks west of the rams, back and forth, toward them and away.
    const a = T * 0.078
    xz = vec2(-6.9 + 0.7 * sin(a), 0)
    xz = vec2(xz.x, farBank(xz.x, 0.75))
    dir = vec2(cos(a), 0)
    scale = 0.14
    kind = 3
    beast = 1
    pose = vec4((dir.x < 0 ? -1 : 1) * xz.x * 36, 0, 0, 0)
  } else if (i < 9.5) {
    xz = vec2(HUT)
    scale = 0.1
    kind = 4
    pose = vec4(6, COLD > 0.6 ? 1 : 0, T, 0)
  } else if (i < 12.5) {
    // The climbers, roped a little apart: waiting at the hut door, on the climb, or on the top waving round the flag.
    const k = i - 10
    const u = max(CLIMBED - k * 0.012, 0)
    xz = vec2(u > 0.0001 ? climbAt(u) : vec2(HUT + vec2(0.07 + k * 0.035, -0.03)))
    dir = vec2(vec2(climbAt(u + 0.01) - climbAt(u - 0.01)) * (CLIMBING < -0.5 ? -1 : 1) + vec2(0.0001, 0))
    scale = 0.042
    kind = 5
    pose = vec4(u * 190, abs(CLIMBING) * (u > 0.0001 && u < 0.999 ? 1 : 0), FLAG > 0.5 && CLIMBED > 0.99 ? step(0.5, fract(T / 6 + k * 0.3)) : 0, k < 0.5 ? 6 : k < 1.5 ? 9 : 5)
  } else if (i < 13.5) {
    xz = vec2(SUMMIT + vec2(0.015, 0))
    scale = 0.075
    kind = 6
    pose = vec4(FLAG, 0, 0, 0)
    hide = FLAG <= 0
  } else if (i < 15.5) {
    // Two fishers on the shore under the village, each casting at its own time.
    xz = vec2(shore)
    dir = vec2(i < 14.5 ? 1 : -1, -0.35)
    scale = 0.07
    kind = 7
    pose = vec4(fract((T + 6 * (i - 14)) / 16), i < 14.5 ? 9 : 5, 0, 0)
  } else if (i < 19.5) {
    // The wolf pack trots a long loop round the meadow east of the village, one behind the other.
    const k = i - 16
    const a = T * 0.037 - k * 0.1
    const wide = 1 + 0.12 * (k - 2 * floor(k / 2))
    xz = vec2(1.4 + 1.5 * wide * cos(a), 0)
    xz = vec2(xz.x, farBank(xz.x, 0.55 + 0.3 * wide * sin(a)))
    dir = vec2(-1.5 * sin(a), 0.3 * cos(a))
    scale = 0.125
    kind = 8
    beast = 1
    pose = vec4(a * 60 + k * 0.37, 0, 0, 0)
  } else if (i < 20.5) {
    // The fox hunts mice in the meadow on the far shore past the wolves: it trots a loop and leaps every 9 seconds.
    const f = fract(T / 9)
    const leap = f > 0.82 && f < 0.97 ? sin(((f - 0.82) / 0.15) * 3.1416) : 0
    const a = T * 0.06
    xz = vec2(4 + 0.7 * cos(a), 0)
    xz = vec2(xz.x, farBank(xz.x, 0.35 + 0.15 * sin(a)))
    lift = 0.05 * leap
    dir = vec2(-0.7 * sin(a), 0.15 * cos(a))
    scale = 0.085
    kind = 9
    beast = 1
    pose = vec4(a * 41 + leap * 0.25, 0, 0, 0)
  } else if (i < 21.5) {
    // The bear ambles along the bank of the east river. It sleeps through the winter.
    xz = vec2(shore)
    dir = vec2(cos(T * 0.045), 0)
    scale = 0.175
    kind = 10
    beast = 1
    pose = vec4((dir.x < 0 ? -1 : 1) * xz.x * 28, 0, 0, 0)
    hide = COLD > 0.9
  } else if (i < 28.5) {
    // The village on the lake's far shore, between the waterfalls: a back row of houses, a front row, and the stave church.
    const j = i - 22
    xz = vec2(shore)
    scale = j < 5.5 ? 0.165 + 0.02 * fract(j * 0.43) : 0.32
    kind = 4
    pose = vec4(j < 5.5 ? j : 7, COLD > 0.6 ? 1 : 0, T, 0)
  } else if (i < 37.5) {
    // The painted village on both banks of the valley's river: red, yellow and blue houses, in turn on the west and the
    // east bank, and the stave church on the west bank at the downstream end.
    const j = i - 29
    const s = 14.3 + 0.27 * (j - 4)
    xz = vec2(midline(s) + (j - 2 * floor(j / 2) < 0.5 ? -0.9 : 0.9) * (1 + 0.15 * fract(j * 0.43)), -s)
    scale = j < 7.5 ? 0.1 + 0.015 * fract(j * 0.43) : 0.17
    kind = 4
    pose = vec4(j < 7.5 ? 10 + j : 8, COLD > 0.6 ? 1 : 0, T, 0)
  } else if (i < 41.5) {
    // Four boats with red and blue hulls on the valley's river, each sailing its own small loop, drawn as the lake's.
    const j = i - 38
    const way = T * 0.04 * (1 + 0.3 * j) + j * 2.1
    const s = 11 + 1.3 * j + 0.45 * cos(way)
    air = vec3(midline(s) + 0.22 * sin(way), WATER + 0.003 * sin(T * 1.6 + j), -s)
    flies = true
    dir = vec2(0.22 * cos(way), 0.45 * sin(way))
    scale = 0.14
    pose = vec4(j - 2 * floor(j / 2) < 0.5 ? BRIGHT : SKYBLUE, 0, 0, 0)
    hide = COLD > 0.98
  } else {
    // Twelve more houses round the lake: six along the far shore east of the church, six on the near shore, plain and painted in turn.
    const j = i - 42
    xz = vec2(shore)
    scale = 0.15 + 0.03 * fract(j * 0.43)
    kind = 4
    pose = vec4(j - 2 * floor(j / 2) < 0.5 ? j - 6 * floor(j / 6) : 10 + j - 8 * floor(j / 8), COLD > 0.6 ? 1 : 0, T, 0)
  }
  // A beast stands on the mean of the ground under its chest and its rump, and tips with the slope between them.
  const reach = vec2((dir / max(length(dir), 0.0001)) * (scale * 0.45 * beast))
  // From the height map, not the land itself: the shader's code has a size cap.
  const fore = vec4(heightsAt(vec2(xz + reach))).x
  const aft = vec4(heightsAt(vec2(xz - reach))).x
  const tip = beast > 0.5 ? clamp(((fore - aft) / (scale * 0.9)) * 0.7, -0.35, 0.35) : pose.w
  const stand = max((fore + aft) * 0.5, i > 20.5 && i < 21.5 ? WATER + 0.005 : -9)
  const at = vec3(flies ? air : vec3(xz.x, stand + lift, xz.y))

  return { at, dir, scale: min(scale, 0.49), kind, pose: vec4(pose.xyz, tip), hide }
}
