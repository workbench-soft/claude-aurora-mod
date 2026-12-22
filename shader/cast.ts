// Where each figure of `roster` is this frame, which way it goes, its size, its kind and its pose. `crowd` draws each as one card.
// Each figure finds the shore once and reads the ground under it once: the terrain is the costliest sum in the shader.
// The beasts' strides follow the ground they cover, so their feet don't slide.
import { abs, cos, floor, fract, max, min, sin, smoothstep, step, still, vec2, vec3, vec4 } from 'claude-code/shader'
import { sail, sailing } from './boats'
import { T } from './daylight'
import { AHEAD, EYE, RIGHT } from './flight'
import { CLIMBED, CLIMBING, climbAt, FLAG, HUT, shoreAt, SUMMIT } from './places'
import { shoreOf, villageBack, wolfTime } from './roster'
import { COLD } from './seasons'
import { ground, WATER } from './terrain'

/** Figure `i`: where it stands, its heading over the ground, its size, its kind, four numbers for its pose, and whether it is out. */
export const cast = (i: number) => {
  const want = vec4(shoreOf(i))
  const shore = vec2(want.z > 0.5 ? shoreAt(want.x, want.y) : vec2(0))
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
  if (i < 2.5) {
    const s = vec4(sail(i))
    air = vec3(s.xyz)
    flies = true
    dir = vec2(sailing(i, s.w))
    scale = 0.25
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
  } else if (i < 5.5) {
    // The ram wanders the east face of the left summit and grazes, head down, for part of every 14 seconds.
    const g = fract(T / 14)
    xz = vec2(-2.3 + 0.12 * sin(T * 0.03), 13.8)
    dir = vec2(cos(T * 0.03), 0)
    scale = 0.065
    kind = 2
    pose = vec4(xz.x * 38, smoothstep(0.3, 0.45, g) * (1 - smoothstep(0.85, 1, g)), 0, 0)
  } else if (i < 6.5) {
    // The snow leopard prowls a ledge on the right summit's west face.
    xz = vec2(0.8 + 0.22 * sin(T * 0.035), 12.6 + 0.05 * sin(T * 0.05))
    dir = vec2(cos(T * 0.035), 0)
    scale = 0.075
    kind = 3
    pose = vec4(xz.x * 24, 0, 0, 0)
  } else if (i < 7.5) {
    xz = vec2(HUT)
    scale = 0.14
    kind = 4
    pose = vec4(6, COLD > 0.6 ? 1 : 0, T, 0)
  } else if (i < 10.5) {
    // The climbers, roped a little apart: waiting at the hut door, on the climb, or on the top waving round the flag.
    const k = i - 8
    const u = max(CLIMBED - k * 0.035, 0)
    xz = vec2(u > 0.0001 ? climbAt(u) : vec2(HUT + vec2(0.08 + k * 0.05, -0.04)))
    dir = vec2(vec2(climbAt(u + 0.01) - climbAt(u - 0.01)) * (CLIMBING < -0.5 ? -1 : 1) + vec2(0.0001, 0))
    kind = 5
    pose = vec4(u * 74, abs(CLIMBING) * (u > 0.0001 && u < 0.999 ? 1 : 0), FLAG > 0.5 && CLIMBED > 0.99 ? step(0.5, fract(T / 6 + k * 0.3)) : 0, k < 0.5 ? 6 : k < 1.5 ? 9 : 5)
  } else if (i < 11.5) {
    xz = vec2(SUMMIT + vec2(0.02, 0))
    scale = 0.12
    kind = 6
    pose = vec4(FLAG, 0, 0, 0)
    hide = FLAG <= 0
  } else if (i < 13.5) {
    // Two fishers on the bank of the river, one standing and one on a stool, each casting at its own time.
    xz = vec2(shore + vec2(0, 0.03))
    dir = vec2(1, -0.3)
    kind = 7
    pose = vec4(fract((T + 6 * (i - 12)) / 16), i - 12, 0, 0)
  } else if (i < 17.5) {
    const k = i - 14
    xz = vec2(shore.x, shore.y - 0.14 - 0.06 * (k - 2 * floor(k / 2)))
    dir = vec2(cos(wolfTime(k)), 0)
    scale = 0.065
    kind = 8
    pose = vec4(xz.x * 22, 0, 0, 0)
  } else if (i < 18.5) {
    // The fox hunts mice in the meadow east of the village: a few steps, then a leap every 9 seconds.
    const f = fract(T / 9)
    const leap = f > 0.82 && f < 0.97 ? sin(((f - 0.82) / 0.15) * 3.1416) : 0
    xz = vec2(shore + vec2(0, 0.45))
    lift = 0.03 * leap
    dir = vec2(cos(T * 0.05), 0)
    scale = 0.045
    kind = 9
    pose = vec4(xz.x * 33 + leap * 0.25, 0, 0, 0)
  } else if (i < 19.5) {
    // The bear wades along the edge of the river. It sleeps through the winter.
    xz = vec2(shore - vec2(0, 0.02))
    dir = vec2(cos(T * 0.025), 0)
    scale = 0.09
    kind = 10
    pose = vec4(xz.x * 23, 0, 0, 0)
    hide = COLD > 0.9
  } else {
    const j = i - 20
    xz = vec2(shore + vec2(0, villageBack(j)))
    scale = j < 5.5 ? 0.12 + 0.015 * fract(j * 0.43) : j < 6.5 ? 0.16 : 0.2
    kind = 4
    pose = vec4(j < 5.5 ? j : j + 1, COLD > 0.6 ? 1 : 0, T, 0)
  }
  const floorY = i > 18.5 ? WATER + 0.01 : -9
  const at = vec3(flies ? air : vec3(xz.x, (i > 26.5 ? WATER + 0.01 : max(ground(xz, 0), floorY)) + lift, xz.y))

  return { at, dir, scale: min(scale, 0.49), kind, pose, hide }
}
