// The list of figures `cast` places, by number: 0 to 2 the boats, 3 and 4 the eagles, 5 the ram, 6 the snow leopard, 7 the hut,
// 8 to 10 the climbers, 11 the flag, 12 and 13 the fishers, 14 to 17 the wolves, 18 the fox, 19 the bear, 20 to 27 the village.
// Here are each kind's card and where along the shore the shore folk stand, so `cast` finds the shore once a figure.
import { floor, fract, sin, vec4 } from 'claude-code/shader'
import { T } from './daylight'

export const CAST = 28

/** Each kind's card, in its own units: left, right, bottom, top. In order: boat, eagle, ram, leopard, building, climber, flag, fisher, wolf, fox, bear. */
export const cardOf = (k: number) =>
  vec4(k < 0.5 ? vec4(-0.36, 0.36, -0.56, 0.84) : k < 1.5 ? vec4(-0.42, 0.36, -0.65, 0.62) : k < 2.5 ? vec4(-0.5, 0.72, -0.02, 0.98) : k < 3.5 ? vec4(-1.15, 0.72, -0.02, 0.8)
    : k < 4.5 ? vec4(-0.62, 0.84, -0.14, 1.6) : k < 5.5 ? vec4(-0.52, 0.48, -0.03, 1.3) : k < 6.5 ? vec4(-0.18, 0.62, -0.02, 1.08) : k < 7.5 ? vec4(-0.45, 1.7, -0.15, 1.85)
    : k < 9.5 ? vec4(-0.95, 0.78, -0.02, 1.05) : vec4(-0.62, 0.86, -0.02, 0.98))

/** The wolves trot back and forth along the south shore, each on the path of the one ahead, 1.7 seconds behind. */
export const wolfTime = (k: number) => (T - k * 1.7) * 0.035
/** The village: six houses along the shore, the chapel behind them, the jetty at the water. */
export const villageX = (j: number) => (j < 5.5 ? -4.3 + j * 0.42 + 0.05 * sin(j * 4.1) : j < 6.5 ? -3.25 : -3.65)
export const villageBack = (j: number) => (j < 5.5 ? 0.18 + 0.28 * fract(j * 1.92) : j < 6.5 ? 0.85 : -0.01)

/** Where along the river figure `i` stands, in x, and on which side: 1 north, -1 south. For the rest, 0. */
export const shoreOf = (i: number) => {
  const x = i < 11.5 ? 0 : i < 13.5 ? 1.55 + (i - 12) * 0.75 : i < 17.5 ? 1 + 2 * sin(wolfTime(i - 14)) : i < 18.5 ? -1.3 + 0.3 * sin(T * 0.05) : i < 19.5 ? 3.6 + 0.45 * sin(T * 0.025) : villageX(i - 20)

  return vec4(x, i > 13.5 && i < 17.5 ? -1 : 1, i > 11.5 ? 1 : 0, floor(i))
}
