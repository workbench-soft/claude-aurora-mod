// Draws everyone in the flight's `cast` onto the 2D view's finished picture, each painted by the flight's `sketch` on the flight's
// card (`placed`): the same boats, eagles, beasts, people and villages, at the same places, with the buildings' shadows.
// The cards stand before the standing camera and move with the baked land (`landUV`). Land or a tree nearer than a figure hides it.
import { clamp, max, min, shapes, size, vec2, vec3, vec4 } from 'claude-code/shader'
import { caught, lightOn } from '../shader/figurelight'
import { placed, PLACED } from '../shader/placed'
import { sketch } from '../shader/sketch'
import { halo, skyColor } from './atmosphere'
import { FADE_IN } from './drift'
import { grade } from './film'
import { fogAt, fogTint } from './fog'
import { landUV } from './pan'
import { pines } from './pines'
import { depthOf, relief } from './relief'
import { sunOn } from './shadows'
import { bakedView, EYE, MARGIN, MARGIN_Y } from './terrain'
import { veils } from './veils'

/** The nearest land or tree at `at` on the baked frame, along the ray `ahead`: x its depth, y how much it covers. */
const blocker = (at: vec2, ahead: number) => {
  const r = vec4(relief.sample(at))
  // At a tree's edge the depth is blended with the empty sky's 0, as the cover is.
  const tree = vec4(pines.sample(at))

  return vec4(min(r.z > 0.5 ? depthOf(r) * ahead : 1000, tree.x > 0.5 ? (tree.y * 32) / min(tree.x, 1) : 1000), max(r.z, tree.x), 0, 0)
}

export const crowd = shapes(
  { count: 4, instances: PLACED, cover: 0.1, draw: 'strip', blend: 'over' },
  (vertex, instance) => {
    const who = placed(vertex, instance)
    // The flight's lens with the horizon at 0.29, on the baked frame, which is `MARGIN` wider and `MARGIN_Y` taller; then back through `landUV` to the screen.
    const baked = vec2(((who.rel.x * 1.5 * size.y) / size.x) / MARGIN, (who.rel.y * 1.5 - 0.21 * who.rel.z) / MARGIN_Y)
    const from = landUV(vec2(0))
    const on = vec2((baked + (0.5 - from) * who.rel.z) / (landUV(vec2(1)) - from))

    return { at: vec4(on * 2 - who.rel.z, 0, who.rel.z), a: vec4(who.a), b: vec4(who.b), hide: who.hide }
  },
  spot => {
    const at = landUV(spot.uv)
    const rd = bakedView(vec2(at * size))
    const fig = sketch(spot, blocker(at, rd.z), rd)
    const cover = fig.cover * FADE_IN
    if (cover < 0.004) {
      return vec4(0)
    }
    const sunny = sunOn(at)
    if (fig.lying > 0.5) {
      return vec4(vec4(0.03, 0.045, 0.075, 1) * (cover * (0.4 + 0.6 * sunny)))
    }
    const haze = vec3(skyColor(rd) + halo(rd) * 0.5)
    const t = spot.a.z / clamp(rd.z, 0.3, 1)
    const pos = vec3(EYE + rd * t)
    const col = lightOn(fig.own, vec2(caught(fig.facing) * vec2(sunny, 1)), pos.y, t * 0.8, skyColor(vec3(0, 1, 0)), haze, fogTint(haze), 0.6 * fogAt(pos.y, t, pos.xz), 0.1)
    const veil = vec4(veils.sample(spot.uv))

    return vec4(vec4(grade(vec3(col * veil.a + veil.rgb), spot.uv, rd, haze), 1) * cover)
  },
)
