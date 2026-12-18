// Cast shadows: the peaks shade each other and the valleys as the sun moves.
// The sun keeps to one arc, so each point of the land has an hour when the sun first clears
// the ridges around it and an hour when it sinks behind them. Both are worked out once, by
// looking from the point toward the sun at ten hours of the day, and each frame only asks
// whether now lies between them.
//   sunlit: x the hour the sun reaches the point, y the hour it leaves, as parts of the day's arc
import { buffer, max, mix, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'
import { ARC, sunAt } from './daylight'
import { heightAt } from './heightmap'
import { depthOf, relief } from './relief'
import { bakedView, EYE } from './terrain'

const HOURS = 10

/** How deep in shadow a point lies with the sun at `hour` of its arc: above 0 a ridge stands in the way. */
const blocked = (pos: vec3, hour: number) => {
  const sun = sunAt(hour * 3.1416)
  let deep = -1
  let far = 0.2
  for (let j = 0; j < 10; j += 1) {
    const at = vec3(pos + sun * far)
    deep = max(deep, (heightAt(at.xz) - at.y - 0.03) / far - 0.012)
    far *= 1.65
  }

  return deep
}

export const sunlit: Buffer = buffer({ once: true, scale: 0.6, filter: 'linear' }, p => {
  const r = vec4(relief.sample(p.uv))
  const pos = vec3(EYE + bakedView(p.point) * depthOf(r))
  let rise = 1
  let set = 0
  let before = 1
  for (let i = 0; i < HOURS; i += 1) {
    const hour = 0.03 + (0.94 * i) / (HOURS - 1)
    const now = blocked(pos, hour)
    // Where the shade ends between two looks, the hour is read off between them.
    const cross = hour - (0.94 / (HOURS - 1)) * (now / (now - before + 0.00001))
    if (now <= 0 && before > 0 && rise >= 1) {
      rise = i > 0 ? cross : 0
    }
    if (now > 0 && before <= 0) {
      set = cross
    }
    if (now <= 0 && i > HOURS - 2) {
      set = 1
    }
    before = now
  }

  return vec4(rise, set, 0, 1)
})

/** How much of the sun reaches the land at `uv` now: 0 in a cast shadow, with a soft edge. */
export const sunOn = (uv: vec2) => {
  const s = vec4(sunlit.sample(uv))

  return mix(0.04, 1, smoothstep(s.x - 0.012, s.x + 0.012, ARC) * smoothstep(s.y + 0.012, s.y - 0.012, ARC))
}
