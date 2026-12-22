// The veils: what hangs in front of the land, so they shift with it as the camera leans. They are soft, so they are drawn at half size and laid over the picture.
import { buffer, dot, mix, size, smoothstep, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { halo, skyColor } from './atmosphere'
import { TILTING } from './drift'
import { fireflies } from './fireflies'
import { fogTint, groundMist } from './fog'
import { lensClouds } from './highclouds'
import { around, HEADING, nearPoint, SHIFT } from './pan'
import { snowfall } from './snow'
import { rainfall } from './storm'
import { summitClouds } from './summitclouds'
import { turnedBy, view } from './terrain'
import { wisps } from './wisps'

/** What hangs in front of the land, laid over `under`: summit and lens clouds, mist, rain, snow, fireflies, ball lightning and wandering lights. */
const veiled = (under: vec3, haze: vec3, X: number, Y: number, W: number, H: number) => {
  let col = vec3(under)
  // The summits stay inside this band of the screen, `H` being the height on it. Their clouds fade in as the summits rise into it in the opening tilt.
  if (H > 0.35 && H < 0.83) {
    let capped = vec3(summitClouds(under, haze, around(X - W * 0.5), Y))
    if (H > 0.4 && H < 0.75) {
      capped = vec3(lensClouds(capped, haze, around(X - W * 0.5), Y))
    }
    col = vec3(mix(under, capped, mix(1, smoothstep(0.35, 0.5, H), TILTING)))
  }
  col = vec3(rainfall(vec3(groundMist(col, fogTint(haze), X, Y)), haze, X, Y))

  return vec3(snowfall(col, haze, X, Y) + fireflies(X, Y) + wisps(X, Y, W))
}

/** The veils over black in rgb, and in a how much of what lies behind them shows. */
export const veils: Buffer = buffer({ scale: 0.5, filter: 'linear', float: 16 }, p => {
  const W = size.x / size.y
  const at = nearPoint(p.point)
  // Across, the veils slide with the turn; their summit clouds come back with the summits after a full turn.
  const X = at.x / size.y + SHIFT
  const Y = at.y / size.y
  const rd = turnedBy(view(at), HEADING)
  const haze = vec3(skyColor(rd) + halo(rd) * 0.5)
  const dark = veiled(vec3(0), haze, X, Y, W, p.uv.y)
  const light = veiled(vec3(1), haze, X, Y, W, p.uv.y)

  return vec4(dark, dot(vec3(light - dark), vec3(0.3333)))
})
