import { expect, test } from 'claude-code/testing'

import { ACROSS, DOWN, picture, pictureSize } from '../hooks/sky-picture'

test('the sky picture has the pixels of its box, within the 2 MiB an Image holds', async () => {
  expect(pictureSize(40, 20)).toEqual({ width: 40 * ACROSS, height: 20 * DOWN })

  const big = pictureSize(255, 255)
  expect(big.width * big.height * 4).toBeLessThanOrEqual(2 * 1024 * 1024)

  const one = picture(30, 12, 5)
  expect(Uint8Array.fromBase64(one.rgba).length).toBe(one.width * one.height * 4)
})
