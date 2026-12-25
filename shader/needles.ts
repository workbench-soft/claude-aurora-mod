// The colour of a tree by its kind and the season. Both views light their trees with it: the flight's `pinelight` and the 2D view's.
import { clamp, fract, mix, vec3 } from 'claude-code/shader'
import { AUTUMN_GOLD, COLD, GREEN } from './seasons'

/** `slot` is the tree's kind as `treeshape` packs it: 0 spruce, 1 pine, 2 broadleaf, 3 larch, 4 birch, 5 the tuft at a foot, 6 snag.
 * `shade` is its needles' shade, past 1.4 under snow, `grain` a noise of its place, so no two trees share a green. */
export const needleOf = (slot: number, shade: number, grain: number) => {
  const own = fract(grain * 5.3)
  const twig = vec3(mix(vec3(0.07, 0.055, 0.045), vec3(0.085, 0.075, 0.068), slot > 4.5 ? 1 : 0))
  const conifer = vec3(slot < 0.5 ? mix(vec3(0.016, 0.034, 0.012), vec3(0.038, 0.062, 0.018), grain) : mix(vec3(0.024, 0.042, 0.014), vec3(0.052, 0.074, 0.024), grain))
  // Larch and birch turn gold in autumn, the broadleaf orange and red; all three are grey twigs in winter.
  const green = vec3(slot < 2.5 ? mix(vec3(0.022, 0.058, 0.014), vec3(0.06, 0.105, 0.028), own) : slot < 3.5 ? mix(vec3(0.03, 0.065, 0.018), vec3(0.075, 0.115, 0.035), grain) : mix(vec3(0.05, 0.1, 0.022), vec3(0.1, 0.16, 0.04), own))
  const turned = vec3(slot < 2.5 ? mix(vec3(0.36, 0.09, 0.02), vec3(0.42, 0.21, 0.03), own) : slot < 3.5 ? vec3(0.26, 0.15, 0.025) * (0.7 + 0.6 * grain) : vec3(0.42, 0.3, 0.03) * (0.7 + 0.6 * own))
  const needle = vec3(slot < 1.5 ? conifer : mix(mix(green, turned, AUTUMN_GOLD), twig, slot > 4.5 ? 1 : COLD))
  // The tuft at a tree's foot: grass by the season.
  const tufted = vec3(mix(needle, mix(mix(vec3(0.075, 0.06, 0.04), vec3(0.045, 0.085, 0.024), GREEN), vec3(0.17, 0.115, 0.035), AUTUMN_GOLD), slot > 4.5 && slot < 5.5 ? 1 : 0))

  return vec3(mix(tufted * (shade > 1.4 ? 0.9 : shade), vec3(0.92, 0.95, 1), shade > 1.4 ? clamp((shade - 0.9) / 7.1, 0, 1) : 0))
}
