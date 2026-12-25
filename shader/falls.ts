// The waterfalls: one down the near face of each main summit, running on a storm day and the day after.
// White where the rock drops away, a stream where the slope eases, mist where it lands, ice in winter.
import { abs, clamp, dot, exp, length, max, mix, smoothstep, vec2, vec3, vec4 } from 'claude-code/shader'
import { SUN, T } from './daylight'
import { lightAt, toned } from './lake'
import { noise1, noise2, step01 } from './noise'
import { COLD } from './seasons'
import { FALLS } from './weather'

/** Lays the falls over `under`, a color times its cover with the cover in a. `n` is the ground's normal, near enough, `grain` the width of one pixel there. */
export const fallsOver = (under: vec4, pos: vec3, n: vec3, grain: number) => {
  const right = step01(pos.x + 1)
  const head = vec2(mix(vec2(-3.38, 12.95), vec2(1.52, 11.8), right))
  const foot = vec2(mix(vec2(-3.1, 11), vec2(1.62, 10), right))
  const seed = 5.3 * right
  const run = length(foot - head)
  const down = vec2((foot - head) / run)
  const from = vec2(pos.xz - head)
  const along = dot(from, down) / run
  // It winds down the face, and its width swells and thins from ledge to ledge.
  const bends = vec3(noise1(vec3(along * 5 + seed, along * 19 + seed, along * 8 + seed + 3)))
  const wander = 0.09 * (bends.x - 0.5) + 0.025 * (bends.y - 0.5)
  const off = from.x * down.y - from.y * down.x + wander * smoothstep(0, 0.25, along)
  const flow = mix(FALLS, 0.55, COLD)
  const steep = smoothstep(0.93, 0.6, n.y)
  // A drop fans out into a veil, and a ledge gathers it back into a stream.
  const wide = (0.01 + 0.022 * along) * (0.5 + 0.5 * flow) * (0.6 + 0.8 * bends.z) * (1 + 1.5 * steep)
  const ends = smoothstep(0, 0.12, along) * smoothstep(1, 0.96, along) * smoothstep(0, 0.15, flow)
  // Long streaks that run down with the water, and strands that part round the rock.
  const speed = T * (0.5 + 1.6 * steep) * (1 - COLD)
  const streak = 0.5 + 0.5 * noise2(vec2(off * 150, along * run * (5 + 9 * steep) - speed))
  const strand = mix(1, smoothstep(0.3, 0.55, noise2(vec2(off * 80 + seed, along * run * 2.5))), 0.65)
  const light = vec3(toned(vec3(lightAt(pos.y, clamp(dot(n, SUN), 0, 1)))))
  const white = vec3(mix(vec3(0.62, 0.72, 0.76), vec3(1), clamp(steep * (0.4 + 0.8 * streak), 0, 1)))
  const water = vec3(mix(white, vec3(0.84, 0.92, 0.97), COLD * 0.8) * light)
  // Spray drifts off the steep drops and hangs where the water lands.
  const landing = vec2(pos.xz - foot)
  const spray = (smoothstep(wide * 6, wide, abs(off)) * steep * 0.4 + 0.45 * exp(-dot(landing, landing) / 0.05)) * ends * flow * (1 - COLD)
  // A stream thinner than a pixel is drawn a pixel wide and that much fainter, so it does not flicker in flight.
  const soft = max(wide, grain)
  const core = smoothstep(soft, soft * 0.2, abs(off)) * (wide / soft) * strand * (0.5 + 0.5 * streak) * (0.5 + 0.5 * steep)
  const veil = 0.3 * steep * smoothstep(wide * 2, wide * 0.6, abs(off)) * streak

  return vec4(mix(mix(under, vec4(light * 0.74, 1), spray * (0.55 + 0.45 * streak)), vec4(water, 1), clamp(core + veil, 0, 1) * ends))
}
