// Where each figure of `roster` is this frame, which way it goes, its size, its kind and its pose. `crowd` draws each as one card.
// Each figure reads the ground under it once: the terrain is the costliest sum in the shader.
// The beasts' strides follow the ground they cover, so their feet don't slide, and they tip with the slope under them.
import { abs, clamp, cos, floor, fract, length, max, min, PI, sin, size, smoothstep, step, still, vec2, vec3, vec4 } from 'claude-code/shader'
import { sail, sailing } from './boats'
import { furred } from './bodies'
import { DAY_NO, T } from './daylight'
import { AHEAD, EYE, homeAt, RIGHT } from './flight'
import { CLIMBED, CLIMBING, climbAt, FLAG, HUT, SUMMIT } from './places'
import { roadZ } from './roads'
import { shapeOf } from './houses'
import { findOf, kindAtPlot } from './roster'
import { COLD } from './seasons'
import { heightsAt } from './heights'
import { riverZ, WATER } from './terrain'

/** Figure `i`: where it stands, its heading over the ground, its size, its kind, four numbers for its pose, and whether it is out. */
export const cast = (i: number) => {
  const home = vec4(homeAt(i))
  // `xz` and `lift` for a figure on the ground; `air` for one that is not, as boats and eagles.
  let xz = vec2(home.xy)
  let lift = 0
  // A building at the water stands no lower than this.
  let floor0 = -9
  let air = vec3(0)
  let flies = i < 5
  let dir = vec2(1, 0)
  let scale = 0.055
  let kind = 0
  let pose = vec4(0)
  let hide = false
  // A beast's walk in turns: it picks one of the 8 pictures of its stride.
  let stride = 0
  if (i < 3) {
    const s = vec4(sail(i))
    air = vec3(s.xyz)
    dir = vec2(sailing(i, s.w))
    scale = 0.19
    kind = 8
    hide = COLD > 0.98
  } else if (i < 4) {
    // Now and then the eagle sweeps across close in front of the drone, beating its wings, then gliding.
    const n = floor((T + 20) / 75)
    const u = (fract((T + 20) / 75) * 75) / 7
    const way = n % 2 < 0.5 ? 1 : -1
    air = vec3(EYE + AHEAD * (0.8 + 0.15 * u) + RIGHT * (way * (u * 2.6 - 1.3)) + vec3(0, 0.1 - 0.12 * u + 0.02 * sin(u * 7), 0))
    dir = vec2(RIGHT.xz * way)
    scale = 0.085 * min(1, size.x / (1.5 * size.y))
    kind = 5
    pose = vec4(floor(fract(T * 1.2) * 7), 7, smoothstep(0.35, 0.6, u), 0)
    hide = u > 1 || still > 0.5
  } else if (i < 5) {
    // The other circles high over the left summit, with a few wingbeats every 11 seconds.
    const a = T * 0.09
    const f = fract(T / 11)
    air = vec3(SUMMIT.x + 1.1 * cos(a), 4.7 + 0.15 * sin(a * 2), SUMMIT.y + 1.1 * sin(a))
    dir = vec2(-sin(a), cos(a))
    scale = 0.13
    kind = 5
    pose = vec4(floor(fract(T * 1.2) * 7), 7, 1 - smoothstep(0.75, 0.8, f) * (1 - smoothstep(0.9, 0.95, f)), 0)
  } else if (i < 8) {
    // Three rams on the meadow over the road west of the village: each walks eight seconds of every fourteen, then stops and grazes.
    const k = i - 5
    const c = (T + k * 5) / 14
    const f = fract(c) * 14
    const a = (floor(c) * 8 + min(f, 8)) * 0.05 + k * 2.1
    xz = vec2(-3.5 + (k - 1) * 0.3 + 0.3 * sin(a), 0.2 + 0.1 * k)
    dir = vec2(cos(a), 0)
    pose = vec4(floor(fract((dir.x < 0 ? -1 : 1) * xz.x * 40) * 6), 7, smoothstep(8, 9, f) * (1 - smoothstep(13, 14, f)), 0)
  } else if (i < 9) {
    // The snow leopard prowls the slope over the lake's east end, slantwise up and down again: from the parked camera it is close and seen from its side.
    const a = T * 0.1
    xz = vec2(0.64 - 0.08 * sin(a), 11 + 0.16 * sin(a))
    dir = vec2(-0.5 * cos(a), cos(a))
    scale = 0.07
    kind = 1
    stride = (dir.y < 0 ? -1 : 1) * xz.y * 15
  } else if (i < 10) {
    xz = vec2(HUT)
    scale = 0.13
    kind = 12
    pose = vec4(0, 0.9, 0.44, 0)
  } else if (i < 13) {
    // The climbers, roped a little apart: waiting at the hut door, on the climb, or on the top waving round the flag.
    const k = i - 10
    const u = max(CLIMBED - k * 0.012, 0)
    xz = vec2(u > 0.0001 ? climbAt(u) : vec2(HUT + vec2(0.07 + k * 0.035, -0.03)))
    dir = vec2(vec2(climbAt(u + 0.01) - xz) * (CLIMBING < -0.5 ? -1 : 1) + vec2(0.0001, 0))
    scale = 0.042
    kind = 6
    // They walk, wave from the top, or stand.
    pose = vec4(abs(CLIMBING) > 0.5 && u > 0.0001 && u < 0.99935 ? floor(fract(u * 190) * 4) : 0, 4, FLAG > 0.5 && CLIMBED > 0.98 ? step(0.5, fract(T / 6 + k * 0.3)) : 0, k)
  } else if (i < 14) {
    xz = vec2(SUMMIT + vec2(0.015, 0))
    scale = 0.075
    kind = 6
    pose = vec4(7, 7, 0, 0)
    hide = FLAG <= 0
  } else if (i < 16) {
    // Two fishers on the pier's head, each casting at its own time.
    xz = vec2(4.8 - 0.45 * i, 9.8)
    floor0 = WATER + 0.045
    dir = vec2(29 - 2 * i, -0.3)
    scale = 0.042
    kind = 6
    const c = fract((T + 6 * (i - 14)) / 16)
    pose = vec4(5, 6, smoothstep(0.8, 0.84, c) * (1 - smoothstep(0.88, 0.9, c)), i - 13)
  } else if (i < 21 || i === 70) {
    // Wolves follow one loop. The foxes take a smaller one and leap every 9 seconds.
    const fox = i >= 20
    const k = i - 16
    const f = fract(T / 9)
    const leap = fox && f > 0.82 && f < 0.97 ? sin(((f - 0.82) / 0.15) * PI) : 0
    const a = T * 0.06 + (fox ? i : -k * 0.17)
    const r = vec2(fox ? vec2(0.7, 0.15) : vec2(0.9, 0.25) * (1 + 0.12 * (k % 2)))
    xz = vec2((fox ? vec2(4, 0.55) : vec2(4.9, 0.95)) + r * vec2(cos(a), sin(a)))
    lift = 0.025 * leap
    dir = vec2(r * vec2(-sin(a), cos(a)))
    scale = fox ? 0.042 : 0.06
    kind = fox ? 3 : 2
    stride = fox ? a * 38 + leap * 0.25 : a * 32 + k * 0.37
  } else if (i < 22) {
    // The bear ambles along the lake's shore west of the village. It sleeps through the winter.
    xz = vec2(-4.1 + 0.35 * sin(T * 0.05), -0.1)
    dir = vec2(cos(T * 0.05), 0)
    floor0 = WATER + 0.004
    scale = 0.08
    kind = 4
    stride = (dir.x < 0 ? -1 : 1) * xz.x * 30
    hide = COLD > 0.9
  } else if (i === 67 || i === 68) {
    // Two fjord horses in the paddock: each takes a few steps, then grazes for a while.
    const c = (T + i * 9) / 24
    const f = fract(c) * 24
    const a = (floor(c) * 6 + min(f, 6)) * 0.07 + i * 3
    dir = vec2(-sin(a), 0.4 * cos(a))
    xz = vec2(home.xy + vec2(0.06 * cos(a) + (i > 67 ? 0.06 : -0.06), 0.03 * sin(a)))
    scale = 0.065
    kind = 10
    pose = vec4(floor(fract(a * 0.9) * 6), 7, smoothstep(6, 7, f) * (1 - smoothstep(22, 23, f)), 0)
  } else if (i > 62 && i < 67) {
    // The carved gods, and the flag on its pole before the town hall.
    dir = vec2(RIGHT.xz)
    kind = i > 65 ? 6 : 11
    scale = i > 65 ? 0.19 : i > 63 ? 0.09 : 0.12
    pose = vec4(i > 65 ? 7 : i - 63, 7, 0, 0)
  } else if (i > 70) {
    // The shrines and the hidden finds: 0 to 2 a carved post, 3 to 5 the old stones and the serpent, 6 a wreck, 7 a raven, 8 a rune stone, 9 a longship and 10 a temple.
    const find = vec4(findOf(i))
    const what = find.z
    const sways = T * (what > 5 ? 0.4 : 0.02) + i * 3
    const raven = what === 7
    xz = vec2(find.xy * 10 + vec2(cos(sways), sin(sways)) * (raven ? 0.3 : what === 5 ? 0.5 : 0))
    floor0 = WATER
    lift = raven ? 0.5 : 0
    dir = vec2(raven ? vec2(-sin(sways), cos(sways)) : RIGHT.xz)
    kind = what > 9 ? 12 : raven ? 5 : what === 6 ? 9 : 11
    scale = abs(find.w)
    hide = find.w < 0 && (COLD > 0.98 || fract(DAY_NO * 0.37 + i * 0.3) > 0.4)
    const frame = raven ? floor(fract(T * 1.3 + i * 0.4) * 7) : what > 7 ? what - 2 : what
    const hue = what === 6 ? -1 : what === 9 ? 2 : what > 2 ? 1 : 0
    pose = vec4(what > 9 ? vec4(what, 0.8, 0.6, 0) : vec4(frame, 7, 0, hue))
  } else if (i > 58) {
    // A fishing boat and two rowing boats moored at the pier, one pulled up on land, and a fishing boat on its way up the river.
    const rowed = i > 59 && i < 63 ? 1 : 0
    const way = T * 0.03
    air = vec3(vec3(i > 68 ? vec2(2.4 + 1.5 * cos(way), riverZ(2.4 + 1.5 * cos(way)) + 0.2 * sin(way)) : home.xy, 0).xzy + vec3(0, WATER + 0.002 * sin(T * 1.7 + i * 2), 0))
    flies = i !== 62
    dir = vec2(i > 68 ? vec2(-sin(way), 0.2 * cos(way)) : home.zw)
    scale = 0.16 - 0.04 * rowed
    kind = 7 + 2 * rowed
    pose = vec4(0, 0, 0, i % 3)
  } else {
    // The buildings, each where `homeOf` puts it. The number in the pose picks the kind and the paint (`houses`), and its w how much smoke its chimney gives.
    const luck = fract(i * 0.37)
    const plot = i > 45 ? kindAtPlot(i) : 0
    // Red most of all, then white, a few ochre ones and grey sheds.
    const look = i > 33 && i < 40 ? -1 : plot > 2.5 ? plot : luck < 0.5 ? 0 : luck < 0.8 ? 1 : luck < 0.9 ? 2 : 3
    kind = 12
    scale = look < -0.5 ? 0.14 : look < 3.5 ? 0.15 + 0.03 * luck : shapeOf(look).z
    floor0 = look === 8 ? WATER - 0.004 : WATER + 0.02
    pose = vec4(look, home.zw, look === 4 ? 1 : 0)
  }
  // Rams, wolves, foxes and the bear keep their distance from the same coast road.
  const beast = furred(kind) ? 1 : 0
  if (kind < 5 && kind !== 1) {
    xz = vec2(xz.x, roadZ(xz.x) + xz.y)
  }
  // A beast stands on the mean of the ground under its chest and its rump, and tips with the slope between them.
  dir = vec2(dir / max(length(dir), 0.0001))
  const reach = vec2(dir * (scale * 0.45 * beast))
  // From the height map, not the land itself: the shader's code has a size cap.
  const fore = vec4(heightsAt(vec2(xz + reach))).x
  const aft = vec4(heightsAt(vec2(xz - reach))).x
  pose = vec4(kind > 0.5 && kind < 4.5 ? vec4(floor(fract(stride) * 8), 0, 0, 0) : pose)
  const tip = beast > 0.5 ? clamp(((fore - aft) / (scale * 0.9)) * 0.7, -0.6, 0.6) : pose.w
  const stand = max((fore + aft) * 0.5, floor0)
  const at = vec3(flies ? air : vec3(xz.x, stand + lift, xz.y))

  return { at, dir, scale: min(scale, 0.49), kind, pose: vec4(pose.xyz, tip), hide }
}
