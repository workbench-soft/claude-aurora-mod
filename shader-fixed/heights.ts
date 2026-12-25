// The land's height under a point, as the flight's figures read it (`heightsAt` in `shader/heights.ts`): in x.
// The 2D view reads its own height map, which covers the land in view.
import { vec2, vec4 } from 'claude-code/shader'
import { heightAt } from './heightmap'

export const heightsAt = (xz: vec2) => vec4(heightAt(xz), 0, 0, 0)
