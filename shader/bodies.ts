// The bodies of the beasts, the eagle, the people and the boats, each modelled once in 3D from rounded limbs. `plates` draws them
// into a sheet of small pictures on the first frame. A body is about 1 long and seen from its side: x forward, y up from the ground,
// z toward the eye. All sizes are in hundredths, since a shader holds only so many bits of numbers and whole ones are small.
// Kinds: 0 a ram, 1 the snow leopard, 2 a wolf, 3 a fox, 4 the bear, 5 an eagle, 6 the people and the flag, 7 a fishing boat, 8 a sailing boat, 9 a rowing boat.
import { abs, atan, clamp, dot, floor, fract, length, max, min, mix, sin, smoothstep, sqrt, step, vec2, vec3, vec4 } from 'claude-code/shader'
import { noise2 } from './noise'

/** Distance to a limb from `a` to `b`, `r` thick at a and `s` at b. */
const bone = (p: vec3, a: vec3, b: vec3, r: number, s: number) => {
  const pa = vec3(p - a)
  const ba = vec3(b - a)
  const h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.01), 0, 1)

  return length(vec3(pa - ba * h)) - mix(r, s, h)
}
/** The nearer of two shapes, grown together where they meet, over a width `k`. */
const joined = (a: number, b: number, k: number) => {
  const h = max(k - abs(a - b), 0) / k

  return min(a, b) - h * h * k * 0.25
}
/** Where a foot is in its step, `phase` in turns: x from 1 ahead to -1 behind while it stands, then back through the air, y how high it is, 0 to 1. */
const tread = (phase: number) => {
  const f = fract(phase)

  return vec2(f < 0.62 ? 1 - f / 0.31 : 2 * smoothstep(0.62, 1, f) - 1, sin(max(f - 0.62, 0) * 8.3))
}
/** One number for each of the four builds: a ram, the leopard, a wolf or fox, the bear. */
const build = (o: vec4, a: number, b: number, c: number, d: number) => dot(o, vec4(a, b, c, d))

/** A beast: `g` its stride in turns, `graze` how far its head is down. */
const beastBody = (at: vec3, o: vec4, fox: number, g: number, graze: number) => {
  // The fox is a small wolf that stands lower, with thinner legs, larger ears and a long brush.
  const p = vec3(vec3(fox > 0.5 ? vec3(at.x * 0.95, at.y * 1.3, at.z * 1.2) : at) - vec3(0, sin(g * 12.56) * 0.8, 0))
  const chest = vec3(build(o, 20, 23, 21, 20), build(o, 57.2958, 40.5, 55, 57.2958), 0)
  const rump = vec3(build(o, -25.7, -30, -29, -31), build(o, 57.31, 45, 55, 57.2958), 0)
  const skull = vec3(mix(vec2(build(o, 46.5, 51.5, 55, 60), build(o, 84, 50, 70, 55)), vec2(50, 14), graze), 0)
  const snout = vec3(skull.xy + mix(vec2(build(o, 12, 9, 18, 17), build(o, -8, -4, -5, -7)), vec2(5, -9), graze), 0)
  let d = bone(p, chest, rump, build(o, 17, 14, 14, 21), build(o, 16, 14, 12, 22))
  // The bear's hump, the others' withers.
  d = joined(d, bone(p, vec3(chest + vec3(-2, build(o, 2, 3, 1, 13), 0)), vec3(chest + vec3(-14, build(o, 1, 1, 0, 5), 0)), build(o, 16, 12, 13, 16), 12), 12)
  d = joined(d, bone(p, vec3(chest + vec3(7, build(o, 7, 4, 4, 5), 0)), skull, build(o, 11, 11, 10, 17), build(o, 6, 8, 7, 11)), 8)
  d = joined(d, bone(p, skull, snout, build(o, 6, 8, 7, 11), build(o, 4, 5, 3, 5)), 3)
  // Ears stand to both sides, so `z` folds.
  const q = vec3(p.x, p.y, abs(p.z))
  const ear = vec3(skull + mix(vec3(-3, build(o, 3, 7, 6, 9), build(o, 6, 5, 3, 7)), vec3(-6, 3, 5), graze))
  d = joined(d, bone(q, ear, vec3(ear + vec3(build(o, -5, -1, -1, 0), build(o, 0, 3, 9, 3), build(o, 4, 1, 1, 1))), build(o, 2, 3, 3, 4), build(o, 1, 2, 0.6, 3)), 2)
  // The tail in three parts: the leopard's as long as its body, the wolf's hanging, the fox's brush level.
  const root = vec3(rump + vec3(build(o, -14, -12, -11, -19), build(o, 5, 5, 2, 4), 0))
  const bend = vec3(root + vec3(build(o, -4, -22, mix(-10, -24, fox), -3), build(o, -7, -23, mix(-17, -8, fox), -5), 0))
  const tip = vec3(bend + vec3(build(o, 0, -25.7, mix(-5, -22, fox), 0), build(o, -2, -1, mix(-16, 2, fox), -2), 2))
  d = joined(d, min(bone(p, root, bend, build(o, 3, 5, 4, 4), build(o, 2, 5.5, 6 + 2 * fox, 4)), min(bone(p, bend, tip, build(o, 2, 5.5, 6 + 2 * fox, 4), build(o, 1, 6, 3, 2)), bone(p, tip, vec3(tip + vec3(-12, 9, 0)), o.y * 15 - 9, o.y * 14 - 9))), 3)
  // The ram's horns: three quarters of a ring on each side of its head.
  const ring = vec2(p.xy - skull.xy - vec2(-6, 1))
  const turn = atan(ring.y, ring.x)
  const horn = length(vec2(length(ring) - 9.5, q.z - 7)) - mix(1.2, 4, smoothstep(-2.6, 1.5, turn)) + (turn < -0.4 && turn > -1.4 ? 9 : 0)
  d = min(d, horn + 30 * (1 - o.x))
  // The legs: near and far, fore and hind.
  const trot = o.z > 0.5 ? 1 : 0
  for (let k = 0; k < 4; k += 1) {
    const hind = k % 2
    const far = k > 1 ? 1 : 0
    const s = vec2(graze > 0 ? vec2(0) : tread(g + 0.5 * far + (1 - hind) * (0.25 + 0.25 * trot)))
    const top = vec3(vec2(mix(vec2(chest.xy + vec2(2, -6)), vec2(rump.xy + vec2(1, -3)), hind)), (1 - 2 * far) * build(o, 6, 7, 5, 11))
    const foot = vec3(mix(chest.x + 1, rump.x - 4, hind) + s.x * build(o, 9, 14, 14, 11), s.y * build(o, 6, 6, 8, 6) + build(o, 2, 4, 3, 5), top.z)
    const knee = vec3(mix(top, foot, mix(0.45, 0.42, hind)) + vec3(mix(-4, 9, hind) - 4 * hind * (o.y + o.w), 0, 0))
    const hock = vec3(mix(top, foot, 0.76) + vec3(mix(0.5, -6 + 4 * o.w, hind), 0, 0))
    const w = vec3(mix(build(o, 6, 8, 6, 13), build(o, 9, 11, 9, 16), hind), mix(build(o, 3, 6, 3.6, 10), build(o, 4, 6.5, 4.5, 11), hind), build(o, 2.3, 4.6, 2.5, 8))
    d = joined(d, min(bone(p, top, knee, w.x, w.y), min(bone(p, knee, hock, w.y, w.z), min(bone(p, hock, foot, w.z, w.z), bone(p, foot, vec3(foot + vec3(build(o, 2, 5, 4, 7), -1, 0)), w.z, w.z)))), 4)
  }

  return d
}

/** The tone of a beast's coat, 0 its dark, 0.5 its own color and 1 its pale. */
const coat = (p: vec3, o: vec4, fox: number, graze: number) => {
  const y = p.y * (1 + 0.3 * fox)
  const fur = 0.24 * (noise2(vec2(p.x * 0.4, p.y)) - 0.5)
  const under = smoothstep(build(o, 47.5, 38, 54, 40), build(o, 40, 29, 44.5, 30), y) * smoothstep(-47.5, -36.5, p.x)
  const back = smoothstep(build(o, 64, 50, 60, 70), build(o, 75, 57.31, 70, 90), y)
  // The leopard: broken rings along its flanks and its tail, small spots on its head and legs.
  const small = p.x > 38 || y < 25.7 && p.x > -50 ? 1 : 0
  const cell = vec2(vec2(p.x + 3 * sin(p.y * 0.3), p.y + 2 * sin(p.x * 0.23)) / (small > 0.5 ? 4.5 : 8.5))
  const id = vec2(floor(cell))
  const v = vec2(fract(cell) - 0.5 - 0.15 * sin(id.yx * 7 + id * 3))
  const r = length(v)
  const ring = small > 0.5 ? smoothstep(0.34, 0.2, r) : smoothstep(0.16, 0.08, abs(r - 0.3)) * step(-0.5, sin(v.x * 9 + id.x)) + 0.35 * smoothstep(0.25, 0.1, r)
  const leopard = mix(0.56 + 0.4 * under, 0.02, min(ring, 1) * (1 - 0.6 * under))
  const wolf = mix(0.5 - 0.3 * back, fox > 0.5 ? 0.95 : 0.78, max(under, smoothstep(60, 57.31, y) * smoothstep(47.5, 55, p.x)))
  const red = p.x < -80 ? 1 : y < 25.7 && p.x > -50 ? 0.05 : wolf + 0.25 * back
  const ram = y > 75 && graze < 0.5 ? 0.6 + 0.3 * sin(p.x + y * 2) : y < 30 ? 0.15 : mix(0.5, 0.95, max(under, smoothstep(-34, -40, p.x)))
  const bear = 0.42 + 0.22 * back + 0.35 * smoothstep(64, 75, p.x) - 0.3 * smoothstep(33.5, 14, y)

  return clamp(dot(o, vec4(ram, leopard, fox > 0.5 ? red : wolf, bear)) + fur, 0, 1)
}

/** An eagle seen from behind, banking: `beat` is where its wings are, -1 down to 1 up. x the distance, y the tone. */
const eagleBody = (p: vec3, beat: number, late: number) => {
  const q = vec3(abs(p.x), p.y, p.z)
  const wrist = vec3(40.5, 8 + 22 * beat, 0)
  const end = vec3(80, wrist.y + 4 + 30 * late, 0)
  // Broad wings: each is a flat board, so its thickness is squeezed.
  const flat = vec3(q.x, q.y, q.z * 2)
  let d = min(bone(flat, vec3(4, 1, 0), wrist, 12, 14), bone(flat, wrist, end, 14, 9))
  const along = vec3((end - wrist) * 0.03)
  for (let k = 0; k < 5; k += 1) {
    const from = vec3(mix(wrist, end, 0.6 + 0.1 * k))
    d = min(d, bone(flat, from, vec3(from + along * (17 - k) + vec3(-along.y, along.x, 0) * (9 - 6 * k)), 3, 1))
  }
  d = min(d, min(bone(p, vec3(0, -8, 3), vec3(0, 10, 3), 7, 7), bone(p, vec3(0, 14, 5), vec3(0, 19, 7), 5, 3)))
  d = min(d, max(bone(flat, vec3(0, -12, 0), vec3(0, -20, 0), 8, 14), -28 - p.y))

  return vec2(d * 0.6, p.y > 11 && q.x < 7 ? 0.95 : 0.35 + 0.2 * smoothstep(50, 10, q.x))
}

/** The people and the flag, by `frame`: 0 to 3 a climber's steps, 4 one waving, 5 a fisher at rest, 6 one casting, 7 the flag. x the distance, y the tone:
 * dark for trousers and boots, the jacket's color in the middle, pale for skin and helmets. */
const personBody = (at: vec3, frame: number) => {
  if (frame > 6) {
    const cloth = max(max(abs(at.x - 28) - 27.3, abs(at.y - 80) - 16), abs(at.z) - 0.8)
    const cross = min(abs(at.x - 20), abs(at.y - 80))

    return vec2(min(cloth, bone(at, vec3(0), vec3(0, 100, 0), 1.2, 1)), at.x < 1.5 ? 1 : cross < 4 ? 0.95 : 0.5)
  }
  const fishes = frame > 4 ? 1 : 0
  const a = frame * 1.55
  const walks = frame < 4 ? 1 : 0
  // A climber leans into the slope.
  const p = vec3(at.x - 0.2 * walks * (at.y - 40), at.y, at.z)
  const step = 15 * sin(a) * walks + 4 * (1 - walks)
  const hip = vec3(0, 46.5, 0)
  const hand = vec3(fishes > 0.5 ? vec3(17, 60, 3) : frame > 3 ? vec3(13, 99, 5) : vec3(17 + step * 0.3, 57.2958, 6))
  let dark = 99
  for (let k = -1; k < 2; k += 2) {
    const knee = vec3(step * k * 0.6 + 4, 24, k * 4)
    dark = min(dark, min(bone(p, vec3(0, 46.5, k * 4), knee, 6, 5), bone(p, knee, vec3(step * k, 3, k * 4), 5, 4)))
  }
  // The fisher's rod.
  const cast = frame > 5 ? vec3(-50, 38, 0) : vec3(100, 40.5, 0)
  dark = min(dark, bone(p, hand, vec3(hand + cast * fishes), 1, 0.6))
  const elbow = vec3((vec3(1, 75, 7) + hand) * 0.5 + vec3(-4, -5, 2))
  const coated = joined(bone(p, hip, vec3(1, 75, 0), 8, 8), min(bone(p, vec3(1, 75, 7), elbow, 4, 3.5), bone(p, elbow, hand, 3.5, 3)), 3)
  const pale = bone(p, vec3(3, 90, 0), vec3(3, 91, 0), 5.5, 6)
  const hat = bone(p, vec3(2, 93, 0), vec3(3, 93, 0), 7, 7)
  const d = min(min(dark, coated), min(pale, hat))

  return vec2(d, d === dark ? 0.08 : d === coated ? 0.5 : d === hat ? 0.9 : 0.8)
}

/** Distance to a box round `c`, `h` its half size. */
const crate = (p: vec3, c: vec3, h: vec3) => {
  const q = vec3(abs(p - c) - h)

  return max(q.x, max(q.y, q.z)) - 0.6
}
/** A boat turned about the upright, `turn` how far its bow points toward the eye, -1 to 1, and toward +x at 0: a fishing boat with its wheelhouse aft, with `sails` a small sloop, or with `oars`
 * an open rowing boat, seen a little from above so its seats and oars show.
 * x the distance, y the tone: dark for windows and tyres, the hull's color in the middle, pale for the house, the deck and the sails. */
const boatBody = (eye: vec3, turn: number, sails: number, oars: number) => {
  const side = sqrt(1 - turn * turn)
  const at = vec3(eye.x, eye.y + 0.4 * oars * eye.z, eye.z)
  const p = vec3(at.x * side + at.z * turn, at.y, at.z * side - at.x * turn)
  const L = mix(60, 40, sails) - 10 * oars
  // The sides swell amidships, meet at the bow and flare toward the rail; the rail sweeps up to the bow.
  const u = clamp(p.x / L, -1, 1)
  const rail = mix(15, 9, sails) + 9 * u * u * (u > 0 ? 1.5 : 0.4)
  const beam = mix(19, 11, sails) * (1 - (u > 0 ? u * u * u : 0.3 * u * u)) * (0.62 + 0.38 * clamp(p.y / rail, 0, 1))
  const hull = max(max(abs(p.z) - beam, max(p.y - rail, 6 * oars - 6 - p.y)) * 0.75, abs(p.x + (1 - p.y / rail) * 5 * (u > 0 ? 1 : 0)) - L)
  const inside = max(max(abs(p.z) - beam + 2.5, rail - 5 - 6 * oars - p.y), abs(p.x) - L + 4)
  let d = max(hull, -inside)
  let tone = p.y < 2.5 ? 0.05 : p.y > rail - 2.5 ? 0.95 : p.y > rail - 5 && inside < 1 ? 0.75 : 0.5
  if (sails > 0.5) {
    const mast = bone(p, vec3(4, 5, 0), vec3(4, 100, 0), 1, 0.7)
    const belly = 6 * sin(clamp((p.y - 14) / 84, 0, 1) * 3.14159)
    const main = max(abs(p.z - belly * clamp((4 - p.x) / 30, 0, 1)) - 0.8, max(max(p.x - 3.5, 15 - p.y), (3.5 - p.x) * 0.92 + (p.y - 97) * 0.38))
    const jib = max(abs(p.z - belly * 0.5) - 0.8, max(max(6 - p.x, 13 - p.y), (p.x - 6) * 0.9 + (p.y - 86) * 0.4))
    const cloth = min(main, jib)
    const rig = min(mast, bone(p, vec3(4, 14, 0), vec3(-33.3, 14, 0), 1, 0.8))
    tone = cloth < min(d, rig) ? 0.95 : rig < d ? 0.2 : tone
    d = min(d, min(cloth, rig))
  } else if (oars > 0.5) {
    // Three seats across, and the oars laid along them.
    const seat = max(max(min(abs(p.x), abs(abs(p.x) - 24)) - 2.5, abs(p.y - 10) - 1.2), abs(p.z) - beam + 1)
    const oar = bone(vec3(p.x, p.y, abs(p.z)), vec3(-40, 13, 5), vec3(30, 13, 6), 1.4, 0.6)
    tone = oar < min(seat, d) ? 0.95 : seat < d ? 0.6 : inside < 1 && p.y < rail - 1 ? 0.3 : tone * 0.8
    d = min(d, min(seat, oar))
  } else {
    const house = crate(p, vec3(-27.3, 27.3, 0), vec3(12, 15, 10))
    const roof = crate(p, vec3(-25.7, 44.5, 0), vec3(15, 0.6, 12))
    const rig = min(bone(p, vec3(-27.3, 40.5, 0), vec3(-27.3, 70, 0), 1.2, 0.8), bone(p, vec3(18, 12, 0), vec3(18, 57.31, 0), 1.2, 0.8))
    const glass = p.y > 31 && p.y < 38 ? 0.05 : 0.95
    tone = min(roof, house) < d ? glass : tone
    tone = rig < min(d, min(house, roof)) ? 0.6 : tone
    d = min(d, min(min(house, roof), rig))
  }

  return vec2(d, tone)
}

/** Which of the four builds a kind has, and whether it is the fox. */
const buildOf = (row: number) => vec4(row < 1 ? 1 : 0, row > 0 && row < 2 ? 1 : 0, row > 1 && row < 4 ? 1 : 0, row > 3 ? 1 : 0)
const foxOf = (row: number) => (row > 2 && row < 4 ? 1 : 0)
/** The body of kind `row` in its picture `frame` at `p`: x the distance to it, y its tone there, but for the beasts, whose coat is `coatOf`. */
export const bodyAt = (p: vec3, row: number, frame: number) => {
  // The ram's last two pictures graze.
  if (row < 5) {
    return vec2(beastBody(p, buildOf(row), foxOf(row), frame / (row < 1 ? 6 : 8), row < 1 ? clamp((frame - 5) * 0.5, 0, 1) : 0), 0)
  }
  if (row < 6) {
    // Seven pictures of a wingbeat, and a glide.
    const a = frame * 0.9

    return eagleBody(p, frame > 6 ? 0.15 : sin(a), frame > 6 ? 0.12 : sin(a - 0.9))
  }

  return vec2(row < 7 ? personBody(p, frame) : boatBody(p, (frame - 3.5) * 0.28, row > 7 && row < 9 ? 1 : 0, row > 8 ? 1 : 0))
}
/** The tone of a beast's coat where the ray met it. */
export const coatOf = (p: vec3, row: number, frame: number) => coat(p, buildOf(row), foxOf(row), row < 1 && frame > 5 ? 1 : 0)
