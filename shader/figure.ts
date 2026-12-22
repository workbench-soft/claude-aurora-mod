// The small figures of the flight are drawn from these parts: an ellipse, a limb, a box, a roof and a four-sided patch,
// each a signed distance, laid over each other with `over`. Each part is painted in one of thirteen materials. A card writes
// its material and tone as one shade (`code`) into the trees' picture, as slot 8, and `pinelight` reads it back (`paintOf`).
import { abs, clamp, cos, dot, floor, fract, length, max, min, mix, sin, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'

/** The materials, in the order `code` packs them: the ones that touch most often sit side by side. */
export const DARK = 0
export const GREY = 1
export const STONE = 2
export const WHITE = 3
export const CREAM = 4
export const RUST = 5
export const RED = 6
export const WOOD = 7
export const LAMP = 8
export const BLUE = 9
/** The bright red and the yellow of the valley village's painted timber. The shade then runs past 1: the trees' picture holds it. */
export const BRIGHT = 10
export const YELLOW = 11
/** The bright Scandinavian blue of the valley village's painted timber and boats. */
export const SKYBLUE = 12
// A shader holds 24 passes with its tables, and the flight has no room for one more, so the colors are picked by hand.
// They are as dark as fur, timber and cloth are beside the trees' needles: brighter ones stand out like stickers.
const color = (m: number) =>
  vec3(m < 0.5 ? vec3(0.018, 0.016, 0.015) : m < 1.5 ? vec3(0.13, 0.122, 0.11) : m < 2.5 ? vec3(0.3, 0.3, 0.31) : m < 3.5 ? vec3(0.5, 0.5, 0.48) : m < 4.5 ? vec3(0.34, 0.28, 0.19)
    : m < 5.5 ? vec3(0.36, 0.14, 0.035) : m < 6.5 ? vec3(0.25, 0.06, 0.04) : m < 7.5 ? vec3(0.105, 0.064, 0.036) : m < 8.5 ? vec3(0.03, 0.03, 0.035) : m < 9.5 ? vec3(0.04, 0.09, 0.27)
    : m < 10.5 ? vec3(0.5, 0.07, 0.035) : m < 11.5 ? vec3(0.55, 0.37, 0.05) : vec3(0.06, 0.2, 0.52))

/** One material and how light it is, 0 to 1, as one shade from 0.15 to 1. */
export const code = (material: number, tone: number) => 0.15 + 0.085 * (material + 0.95 * clamp(tone, 0, 1))
/** The color a figure's shade stands for, in rgb, and in w 1 where it is a window that glows by night. */
export const paintOf = (shade: number) => {
  const k = max((shade - 0.15) / 0.085, 0)
  const m = min(floor(k + 0.001), 12)
  const tone = clamp((k - m) / 0.95, 0, 1)

  return vec4(color(m) * (0.45 + 0.65 * tone), m > 7.5 && m < 8.5 ? 1 : 0)
}

/** Lays a part over what is drawn: x the shade, y the cover. Its material shows where it covers more than half, or more than all before it. */
export const over = (drawn: vec2, cover: number, material: number, tone: number) =>
  vec2(cover > 0.5 || cover > drawn.y ? code(material, tone) : drawn.x, max(drawn.y, cover))

/** The cover of a part at signed distance `d`, with `e` the blur of a pixel. A part thinner than a pixel fades instead of breaking up. */
export const fill = (d: number, e: number) => smoothstep(e, -e, d)
export const thin = (d: number, width: number, e: number) => smoothstep(e, -e, d - max(width, e * 0.5)) * min(1, width / max(e * 0.5, 0.0001))

/** Distance to an ellipse round `c` with radii `r`, close to true near its edge. */
export const ellipse = (p: vec2, c: vec2, r: vec2) => (length(vec2((p - c) / r)) - 1) * min(r.x, r.y)
/** Distance to a limb from `a` to `b`, `r` thick at a and `s` at b. */
export const limb = (p: vec2, a: vec2, b: vec2, r: number, s: number) => {
  const pa = vec2(p - a)
  const ba = vec2(b - a)
  const h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0, 1)

  return length(vec2(pa - ba * h)) - mix(r, s, h)
}
/** Distance to a box round `c`, `h` its half size. */
export const box = (p: vec2, c: vec2, h: vec2) => {
  const q = vec2(abs(p - c) - h)

  return length(vec2(max(q, vec2(0)))) + min(max(q.x, q.y), 0)
}
/** Distance to a roof on the line `y0` from `x0` to `x1`, peaking at `top` over its middle. */
export const roof = (p: vec2, x0: number, x1: number, y0: number, top: number) => {
  const half = (x1 - x0) * 0.5
  const rise = top - y0

  return max((abs(p.x - x0 - half) * rise + (p.y - top) * half) / length(vec2(rise, half)), y0 - p.y)
}
/** Distance outside the edge from `a` to `b`: the inside is on its left. */
const edge = (p: vec2, a: vec2, b: vec2) => {
  const ab = vec2(b - a)
  const ap = vec2(p - a)

  return (ab.y * ap.x - ab.x * ap.y) / max(length(ab), 0.000001)
}
/** Distance to a patch with four corners, in turn against the clock. */
export const patch = (p: vec2, a: vec2, b: vec2, c: vec2, d: vec2) => max(max(edge(p, a, b), edge(p, b, c)), max(edge(p, c, d), edge(p, d, a)))

/** `p` turned by `angle` round `c`, to tip a body or a limb. */
export const turned = (p: vec2, c: vec2, angle: number) => {
  const q = vec2(p - c)

  return vec2(c + vec2(q.x * cos(angle) + q.y * sin(angle), q.y * cos(angle) - q.x * sin(angle)))
}

/** `over` for a shape: `d` its distance, `e` a pixel's blur. */
export const ink = (drawn: vec2, d: number, e: number, material: number, tone: number) => vec2(over(drawn, fill(d, e), material, tone))
/** A soft shadow on the ground under a figure, `reach` to each side of its middle. */
export const shadow = (p: vec2, reach: number) => 0.42 * smoothstep(1, 0.25, length(vec2(p.x / reach, p.y / 0.04)))

/** Where a foot is in its step, `phase` in turns: x runs from 1 ahead to -1 behind while it stands, then swings back to the front, y is how high it is off the ground, 0 to 1. */
export const tread = (phase: number) => {
  const f = fract(phase)
  const air = clamp((f - 0.62) / 0.38, 0, 1)

  return vec2(f < 0.62 ? 1 - (2 * f) / 0.62 : -1 + 2 * air * air * (3 - 2 * air), sin(air * 3.1416))
}
/** A foreleg `w` thick from the shoulder `top` to the `foot`, the elbow a little back. */
export const foreleg = (p: vec2, top: vec2, foot: vec2, w: number) => {
  const elbow = vec2(mix(top, foot, 0.46) + vec2(-0.08 * top.y, 0))

  return min(limb(p, top, elbow, w * 1.25, w * 0.8), limb(p, elbow, foot, w * 0.8, w * 0.62))
}
/** A hind leg from the hip `top` to the `foot`: a broad thigh, the knee forward and the hock back. */
export const hindleg = (p: vec2, top: vec2, foot: vec2, w: number) => {
  const knee = vec2(mix(top, foot, 0.4) + vec2(0.2 * top.y, 0))
  const hock = vec2(mix(top, foot, 0.74) + vec2(-0.14 * top.y, 0))

  return min(limb(p, top, knee, w * 1.9, w), min(limb(p, knee, hock, w, w * 0.68), limb(p, hock, foot, w * 0.68, w * 0.6)))
}
/** A fore and a hind leg of a beast, drawn over `drawn`: the hind foot lands at stride `g`, the fore foot `lag` of a stride later.
 * `feet` is where the fore and the hind foot stand, `step` how far they reach and lift, `w` their widths, `paint` the material and tone. */
export const legs = (drawn: vec2, p: vec2, e: number, g: number, lag: number, shoulder: vec2, hip: vec2, feet: vec2, step: vec2, w: vec2, paint: vec2) => {
  const a = vec2(tread(g + lag))
  const b = vec2(tread(g))
  const fore = vec2(ink(drawn, foreleg(p, shoulder, vec2(feet.x + a.x * step.x, a.y * step.y), w.x), e, paint.x, paint.y))

  return vec2(ink(fore, hindleg(p, hip, vec2(feet.y + b.x * step.x, b.y * step.y), w.y), e, paint.x, paint.y))
}
