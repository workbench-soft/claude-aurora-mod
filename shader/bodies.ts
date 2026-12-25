// The bodies of the beasts, the eagle, the people and the boats, each modelled once in 3D from rounded limbs. `plates` draws them
// into a sheet of small pictures on the first frame. A body is about 1 long and seen from its side: x forward, y up from the ground,
// z toward the eye. All sizes are in hundredths, since a shader holds only so many bits of numbers and whole ones are small.
// Kinds: 0 a ram, 1 the snow leopard, 2 a wolf, 3 a fox, 4 the bear, 5 an eagle, 6 the people and the flag, 7 a fishing boat, 8 a sailing boat, 9 a rowing boat,
// 10 a fjord horse, 11 the carved figures.
import { abs, atan, clamp, dot, floor, fract, length, max, min, mix, PI, sin, smoothstep, sqrt, vec2, vec3, vec4 } from 'claude-code/shader'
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
/** Four numbers for each of the five builds: a ram, the leopard, a wolf or fox, the bear, and the horse, for which `o` is 0. */
const build = (o: vec4, a: vec4, b: vec4, c: vec4, d: vec4, e: vec4) => vec4(a * o.x + b * o.y + c * o.z + d * o.w + e * (1 - dot(o, vec4(1))))

/** A beast: `g` its stride in turns, `graze` how far its head is down. */
const beastBody = (at: vec3, o: vec4, fox: number, g: number, graze: number) => {
  // The fox is a small wolf that stands lower, with thinner legs, larger ears and a long brush.
  const p = vec3(vec3(fox > 0.5 ? vec3(at.x * 0.95, at.y * 1.3, at.z * 1.2) : at) - vec3(0, sin(g * 4 * PI) * 0.8, 0))
  // Where its chest and its rump are, its skull and how far its nose lies from there, and how thick each is.
  const trunk = build(o, vec4(20, 57, -26, 57), vec4(23, 40, -30, 45), vec4(21, 55, -29, 55), vec4(20, 57, -31, 57), vec4(21, 62, -26, 63))
  const head = vec4(mix(build(o, vec4(46, 84, 12, -8), vec4(52, 50, 9, -4), vec4(55, 70, 18, -5), vec4(60, 55, 17, -7), vec4(46, 89, 17, -15)), vec4(50, 14, 5, -9), graze))
  const thick = build(o, vec4(17, 16, 6, 4), vec4(14, 14, 8, 5), vec4(14, 12, 7, 3), vec4(21, 22, 11, 5), vec4(15, 16, 8, 5))
  // The bear's hump, the others' withers: its two ends' heights, how thick it is and how thick the neck starts.
  const hump = build(o, vec4(2, 1, 16, 11), vec4(3, 1, 12, 11), vec4(1, 0, 13, 10), vec4(13, 5, 16, 17), vec4(4, 2, 14, 14))
  // The ears: how high and how far apart they stand, and where their tips point. Then their thickness, and how high the neck starts.
  const ear = build(o, vec4(3, 6, -5, 0), vec4(7, 5, -1, 3), vec4(6, 3, -1, 9), vec4(9, 7, 0, 3), vec4(6, 3, 1, 7))
  const lobe = build(o, vec4(2, 1, 4, 7), vec4(3, 2, 1, 4), vec4(3, 0.6, 1, 4), vec4(4, 3, 1, 5), vec4(2, 0.6, 1, 8))
  // The tail in three parts: the leopard's as long as its body, the wolf's and the horse's hanging, the fox's brush level.
  const root = build(o, vec4(-14, 5, 3, 2), vec4(-12, 5, 5, 6), vec4(-11, 2, 4, 6 + 2 * fox), vec4(-19, 4, 4, 4), vec4(-14, 6, 3, 5))
  const bend = build(o, vec4(-4, -7, 0, -2), vec4(-22, -23, -26, -1), vec4(vec4(-10, -17, -5, -16) + fox * vec4(-14, 9, -17, 18)), vec4(-3, -5, 0, -2), vec4(-7, -14, -1, -26))
  const from = vec2(trunk.zw + root.xy)
  const mid = vec2(from + bend.xy)
  const end = vec2(mid + bend.zw)
  const lug = vec3(head.xy + mix(vec2(-3, ear.x), vec2(-6, 3), graze), ear.y)
  // Three widths for the legs' tops, their steps and their feet.
  const leg = build(o, vec4(6, 9, 6, 2), vec4(7, 14, 6, 4), vec4(5, 14, 8, 3), vec4(11, 11, 6, 5), vec4(6, 11, 6, 3))
  const limbs = build(o, vec4(6, 3, 9, 4), vec4(8, 6, 11, 6), vec4(6, 4, 9, 4), vec4(13, 10, 16, 11), vec4(7, 4, 10, 5))
  const shin = build(o, vec4(2, 2, 1, 0), vec4(5, 5, 6, 0), vec4(2, 4, 3, 0), vec4(8, 7, 2, 0), vec4(3, 3, 3, 0))
  let d = 99
  // Trunk, hump, neck, skull, ears, tail, the leopard's tail end and the horse's mane, each grown together with what is there.
  for (let k = 0; k < 9; k += 1) {
    let a = vec4(0)
    let b = vec4(0)
    if (k < 1) {
      a = vec4(trunk.xy, 0, thick.x)
      b = vec4(trunk.zw, 0, thick.y)
    } else if (k < 2) {
      a = vec4(trunk.x - 2, trunk.y + hump.x, 0, hump.z)
      b = vec4(trunk.x - 14, trunk.y + hump.y, 0, 12)
    } else if (k < 3) {
      a = vec4(trunk.x + 7, trunk.y + lobe.w, 0, hump.w)
      b = vec4(head.xy, 0, thick.z)
    } else if (k < 4) {
      a = vec4(head.xy, 0, thick.z)
      b = vec4(head.xy + head.zw, 0, thick.w)
    } else if (k < 5) {
      a = vec4(lug, lobe.x)
      b = vec4(lug + vec3(ear.zw, lobe.z), lobe.y)
    } else if (k < 6) {
      a = vec4(from, 0, root.z)
      b = vec4(mid, 0, root.w)
    } else if (k < 7) {
      a = vec4(mid, 0, root.w)
      b = vec4(end, 2, shin.z)
    } else if (k < 8) {
      a = vec4(end, 2, o.y * 15 - 9)
      b = vec4(end.x - 12, end.y + 9, 2, o.y * 14 - 9)
    } else {
      a = vec4(trunk.x + 3, trunk.y + 21, 0, 4)
      b = vec4(head.x - 7, head.y + 6, 0, 4)
    }
    d = joined(d, bone(vec3(p.xy, k > 3 && k < 5 ? abs(p.z) : p.z), a.xyz, b.xyz, a.w, b.w) + (k > 7 ? 30 * dot(o, vec4(1)) : 0), k < 2 ? 12 : k < 3 ? 8 : 3)
  }
  // The ram's horns: three quarters of a ring on each side of its head.
  const ring = vec2(p.xy - head.xy - vec2(-6, 1))
  const turn = atan(ring.y, ring.x)
  const horn = length(vec2(length(ring) - 9.5, abs(p.z) - 7)) - mix(1.2, 4, smoothstep(-2.6, 1.5, turn)) + (turn < -0.4 && turn > -1.4 ? 9 : 0)
  d = min(d, horn + 30 * (1 - o.x))
  // The legs: near and far, fore and hind.
  const trot = o.z > 0.5 ? 1 : 0
  for (let k = 0; k < 4; k += 1) {
    const hind = k % 2
    const far = k > 1 ? 1 : 0
    const s = vec2(graze > 0 ? vec2(0) : tread(g + 0.5 * far + (1 - hind) * (0.25 + 0.25 * trot)))
    const top = vec3(mix(trunk.x + 2, trunk.z + 1, hind), mix(trunk.y - 6, trunk.w - 3, hind), (1 - 2 * far) * leg.x)
    const foot = vec3(mix(trunk.x + 1, trunk.z - 4, hind) + s.x * leg.y, s.y * leg.z + leg.w, top.z)
    const w = vec3(mix(limbs.xy, limbs.zw, hind), shin.x)
    // Down from the hip over the knee and the hock to the foot and its toes.
    let last = vec3(top)
    let limb = 99
    for (let j = 0; j < 4; j += 1) {
      const next = vec3(j < 1 ? mix(top, foot, mix(0.45, 0.42, hind)) + vec3(mix(-4, 9, hind) - 4 * hind * (o.y + o.w), 0, 0) : j < 2 ? mix(top, foot, 0.76) + vec3(mix(0.5, -6 + 4 * o.w, hind), 0, 0) : j < 3 ? foot : foot + vec3(shin.y, -1, 0))
      limb = min(limb, bone(p, last, next, j < 1 ? w.x : j < 2 ? w.y : w.z, j < 1 ? w.y : w.z))
      last = vec3(next)
    }
    d = joined(d, limb, 4)
  }

  return d
}

/** The tone of a beast's coat, 0 its dark, 0.5 its own color and 1 its pale. */
const coat = (p: vec3, o: vec4, fox: number, graze: number) => {
  const y = p.y * (1 + 0.3 * fox)
  const fur = 0.24 * (noise2(vec2(p.x * 0.4, p.y)) - 0.5)
  // Where the pale belly ends and the dark back starts.
  const line = build(o, vec4(48, 40, 64, 75), vec4(38, 29, 50, 57), vec4(54, 44, 60, 70), vec4(40, 30, 70, 90), vec4(56, 46, 70, 78))
  const under = smoothstep(line.x, line.y, y) * smoothstep(-48, -36, p.x)
  const back = smoothstep(line.z, line.w, y)
  // The leopard: broken rings along its flanks and its tail, small spots on its head and legs.
  const small = p.x > 38 || y < 26 && p.x > -50 ? 1 : 0
  const cell = vec2(vec2(p.x + 3 * sin(p.y * 0.3), p.y + 2 * sin(p.x * 0.23)) / (small > 0.5 ? 4.5 : 8.5))
  const id = vec2(floor(cell))
  const v = vec2(fract(cell) - 0.5 - 0.15 * sin(id.yx * 7 + id * 3))
  const r = length(v)
  const ring = small > 0.5 ? smoothstep(0.34, 0.2, r) : smoothstep(0.16, 0.08, abs(r - 0.3)) * step(-0.5, sin(v.x * 9 + id.x)) + 0.35 * smoothstep(0.25, 0.1, r)
  const leopard = mix(0.56 + 0.4 * under, 0.02, min(ring, 1) * (1 - 0.6 * under))
  const wolf = mix(0.5 - 0.3 * back, fox > 0.5 ? 0.95 : 0.78, max(under, smoothstep(60, 57, y) * smoothstep(48, 55, p.x)))
  const red = p.x < -80 ? 1 : y < 26 && p.x > -50 ? 0.05 : wolf + 0.25 * back
  const ram = y > 75 && graze < 0.5 ? 0.6 + 0.3 * sin(p.x + y * 2) : y < 30 ? 0.15 : mix(0.5, 0.95, max(under, smoothstep(-34, -40, p.x)))
  const bear = 0.42 + 0.22 * back + 0.35 * smoothstep(64, 75, p.x) - 0.3 * smoothstep(34, 14, y)
  // The fjord horse is dun, with dark legs, tail and mane and a pale nose.
  const crest = p.y - mix(75 + (p.x - 21) * 1.1, 80 - (p.x - 21) * 1.5, graze)
  const horse = y < 24 || p.x < -43 || (p.x > 12 && crest > 5 && p.x < 46 - 40 * graze) ? 0.12 : mix(0.5, 0.9, max(under, smoothstep(56, 62, p.x)))

  return clamp(dot(o, vec4(ram, leopard, fox > 0.5 ? red : wolf, bear)) + horse * (1 - dot(o, vec4(1))) + fur * (0.5 + 0.5 * dot(o, vec4(1))), 0, 1)
}

/** An eagle seen from behind, banking: `beat` is where its wings are, -1 down to 1 up. x the distance, y the tone. */
const eagleBody = (p: vec3, beat: number, late: number) => {
  const q = vec3(abs(p.x), p.y, p.z)
  const wrist = vec3(40, 8 + 22 * beat, 0)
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
    const cloth = max(max(abs(at.x - 28) - 27, abs(at.y - 80) - 16), abs(at.z) - 0.8)
    const cross = min(abs(at.x - 20), abs(at.y - 80))

    return vec2(min(cloth, bone(at, vec3(0), vec3(0, 100, 0), 1.2, 1)), at.x < 1.5 ? 1 : cross < 4 ? 0.95 : 0.5)
  }
  const fishes = frame > 4 ? 1 : 0
  const a = frame * 1.6
  const walks = frame < 4 ? 1 : 0
  // A climber leans into the slope.
  const p = vec3(at.x - 0.2 * walks * (at.y - 40), at.y, at.z)
  const step = 15 * sin(a) * walks + 4 * (1 - walks)
  const hip = vec3(0, 46, 0)
  const hand = vec3(fishes > 0.5 ? vec3(17, 60, 3) : frame > 3 ? vec3(13, 99, 5) : vec3(17 + step * 0.3, 57, 6))
  let dark = 99
  for (let k = -1; k < 2; k += 2) {
    const knee = vec3(step * k * 0.6 + 4, 24, k * 4)
    dark = min(dark, min(bone(p, vec3(0, 46, k * 4), knee, 6, 5), bone(p, knee, vec3(step * k, 3, k * 4), 5, 4)))
  }
  // The fisher's rod.
  const cast = frame > 5 ? vec3(-50, 38, 0) : vec3(100, 40, 0)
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
    const belly = 6 * sin(clamp((p.y - 14) / 84, 0, 1) * PI)
    const main = max(abs(p.z - belly * clamp((4 - p.x) / 30, 0, 1)) - 0.8, max(max(p.x - 3.5, 15 - p.y), (3.5 - p.x) * 0.92 + (p.y - 97) * 0.38))
    const jib = max(abs(p.z - belly * 0.5) - 0.8, max(max(6 - p.x, 13 - p.y), (p.x - 6) * 0.9 + (p.y - 86) * 0.4))
    const cloth = min(main, jib)
    const rig = min(mast, bone(p, vec3(4, 14, 0), vec3(-33, 14, 0), 1, 0.8))
    tone = cloth < min(d, rig) ? 0.95 : rig < d ? 0.2 : tone
    d = min(d, min(cloth, rig))
  } else if (oars > 0.5) {
    // Three seats across, and the oars laid along them.
    const seat = max(max(min(abs(p.x), abs(abs(p.x) - 24)) - 2.5, abs(p.y - 10) - 1.2), abs(p.z) - beam + 1)
    const oar = bone(vec3(p.x, p.y, abs(p.z)), vec3(-40, 13, 5), vec3(30, 13, 6), 1.4, 0.6)
    tone = oar < min(seat, d) ? 0.95 : seat < d ? 0.6 : inside < 1 && p.y < rail - 1 ? 0.3 : tone * 0.8
    d = min(d, min(seat, oar))
  } else {
    const house = crate(p, vec3(-27, 27, 0), vec3(12, 15, 10))
    const roof = crate(p, vec3(-26, 44, 0), vec3(15, 0.6, 12))
    const rig = min(bone(p, vec3(-27, 40, 0), vec3(-27, 70, 0), 1.2, 0.8), bone(p, vec3(18, 12, 0), vec3(18, 57, 0), 1.2, 0.8))
    const glass = p.y > 31 && p.y < 38 ? 0.05 : 0.95
    tone = min(roof, house) < d ? glass : tone
    tone = rig < min(d, min(house, roof)) ? 0.6 : tone
    d = min(d, min(min(house, roof), rig))
  }

  return vec2(d, tone)
}

/** The gods carved from tree trunks, by `frame`: 0 Odin with his hat, spear and ravens, 1 Thor with his hammer raised, 2 Freyja between her cats.
 * x the distance, y the tone: dark in the knife's cuts, pale on the edges. */
const carvedBody = (p: vec3, frame: number) => {
  // The head, and a robe that is one with the trunk, on a stump.
  const broad = frame > 0 && frame < 2 ? 3 : 0
  const robe = joined(bone(p, vec3(0, 12, 0), vec3(0, 58, 0), 15 - 2 * broad, 6 + broad), bone(p, vec3(-6, 64, 0), vec3(6, 64, 0), 6 + broad, 6 + broad), 6)
  let d = min(robe, max(length(p.xz) - 15, p.y - 6))
  let tone = d === robe ? 0.5 + 0.24 * sin(atan(p.x, p.z + 3) * 14) * smoothstep(8, 16, p.y) : 0.5
  const head = min(bone(p, vec3(2, 78, 3), vec3(1, 82, 3), 6, 6), frame < 1 ? max(length(vec2(p.x - 2, p.z - 3)) - 15, abs(p.y - 87 + 0.1 * p.x) - 1) * 0.8 : 99)
  d = min(d, head)
  for (let k = 0; k < 8; k += 1) {
    // Where limb `k` starts and how thick it is there, and the same where it ends. The first 3 are pale, the next 2 dark.
    let a = vec4(0)
    let b = vec4(0)
    if (frame < 1) {
      // Odin: beard, spear and its head, a raven on each shoulder, the hat's crown, the arm with the spear and the other on his breast.
      if (k < 1) {
        a = vec4(3, 75, 8, 5)
        b = vec4(6, 54, 10, 1)
      } else if (k < 2) {
        a = vec4(20, 3, 8, 1)
        b = vec4(20, 90, 8, 1)
      } else if (k < 3) {
        a = vec4(20, 90, 8, 4)
        b = vec4(20, 101, 8, 0)
      } else if (k < 4) {
        a = vec4(14, 75, 2, 4)
        b = vec4(20, 69, 2, 1)
      } else if (k < 5) {
        a = vec4(14, 80, 2, 3)
        b = vec4(19, 80, 2, 0)
      } else if (k < 6) {
        a = vec4(2, 88, 3, 7)
        b = vec4(-1, 97, 3, 2)
      } else if (k < 7) {
        a = vec4(9, 63, 5, 5)
        b = vec4(20, 54, 8, 4)
      } else {
        a = vec4(-9, 63, 5, 5)
        b = vec4(-2, 45, 12, 4)
      }
    } else if (frame < 2) {
      // Thor: beard, the hammer's head over his own and its shaft, legs apart, an iron cap, both upper arms, the lifted forearm and the hand at the belt.
      if (k < 1) {
        a = vec4(0, 75, 7, 6)
        b = vec4(0, 60, 10, 2)
      } else if (k < 2) {
        a = vec4(9, 95, 4, 6)
        b = vec4(26, 95, 4, 6)
      } else if (k < 3) {
        a = vec4(18, 72, 5, 2)
        b = vec4(18, 95, 4, 2)
      } else if (k < 4) {
        a = vec4(6, 30, 2, 7)
        b = vec4(8, 6, 2, 6)
      } else if (k < 5) {
        a = vec4(0, 83, 3, 7)
        b = vec4(0, 86, 2, 6)
      } else if (k < 6) {
        a = vec4(10, 65, 2, 6)
        b = vec4(20, 60, 4, 5)
      } else if (k < 7) {
        a = vec4(20, 60, 4, 5)
        b = vec4(18, 80, 5, 4)
      } else {
        a = vec4(-20, 60, 4, 5)
        b = vec4(-7, 43, 10, 4)
      }
    } else {
      // Freyja: braids, a band round her hair, her necklace, a cat sitting on each side, folded arms and the cats' ears.
      if (k < 1) {
        a = vec4(5, 80, 6, 3)
        b = vec4(6, 45, 10, 2)
      } else if (k < 2) {
        a = vec4(0, 84, 2, 7)
        b = vec4(0, 86, 2, 7)
      } else if (k < 3) {
        a = vec4(0, 65, 8, 3)
        b = vec4(3, 66, 8, 2)
      } else if (k < 4) {
        a = vec4(22, 7, 5, 7)
        b = vec4(20, 20, 5, 4)
      } else if (k < 5) {
        a = vec4(19, 26, 7, 5)
        b = vec4(18, 26, 9, 4)
      } else if (k < 6) {
        a = vec4(9, 62, 3, 4)
        b = vec4(1, 45, 12, 3)
      } else {
        a = vec4(k < 7 ? 22 : 16, 28, 7, 2)
        b = vec4(k < 7 ? 22 : 15, 34, 7, 0)
      }
    }
    const both = frame > 1 || (k > 2 && k < 4) || (frame < 1 ? k > 3 && k < 5 : k > 4 && k < 6)
    const near = bone(vec3(both ? abs(p.x) : p.x, p.y, p.z), a.xyz, b.xyz, a.w, b.w)
    tone = near < d ? (k < 3 ? 0.85 : k < 5 ? 0.2 : 0.5) : tone
    d = min(d, near)
  }

  // The grain of the wood.
  return vec2(d * 0.9, tone + 0.3 * (noise2(vec2(p.x * 0.7, p.y * 0.08)) - 0.5))
}

/** Which of the four builds a kind has, and whether it is the fox. */
const buildOf = (row: number) => vec4(row < 1 ? 1 : 0, row > 0 && row < 2 ? 1 : 0, row > 1 && row < 4 ? 1 : 0, row > 3 && row < 5 ? 1 : 0)
const foxOf = (row: number) => (row > 2 && row < 4 ? 1 : 0)
/** The beasts, whose pictures step, and those of them that graze. */
export const furred = (row: number) => row < 5 || (row > 9 && row < 11)
const grazes = (row: number) => row < 1 || (row > 9 && row < 11)
/** The body of kind `row` in its picture `frame` at `p`: x the distance to it, y its tone there, but for the beasts, whose coat is `coatOf`. */
export const bodyAt = (p: vec3, row: number, frame: number) => {
  // The last two pictures of the ram and the horse graze.
  if (furred(row)) {
    return vec2(beastBody(p, buildOf(row), foxOf(row), frame / (grazes(row) ? 6 : 8), grazes(row) ? clamp((frame - 5) * 0.5, 0, 1) : 0), 0)
  }
  if (row > 10) {
    return carvedBody(p, frame)
  }
  if (row < 6) {
    // Seven pictures of a wingbeat, and a glide.
    const a = frame * 0.9

    return eagleBody(p, frame > 6 ? 0.15 : sin(a), frame > 6 ? 0.12 : sin(a - 0.9))
  }

  return vec2(row < 7 ? personBody(p, frame) : boatBody(p, (frame - 3.5) * 0.28, row > 7 && row < 9 ? 1 : 0, row > 8 ? 1 : 0))
}
/** The tone of a beast's coat where the ray met it. */
export const coatOf = (p: vec3, row: number, frame: number) => coat(p, buildOf(row), foxOf(row), grazes(row) && frame > 5 ? 1 : 0)
