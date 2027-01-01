import { describe, expect, it } from 'vitest'
import { fingerDistance, pinchZoom } from './pinchZoom.ts'

describe('pinch zoom', () => {
  it('measures the gap between two fingers', () => {
    expect(fingerDistance({ clientX: 0, clientY: 0 }, { clientX: 3, clientY: 4 })).toBe(5)
  })

  it.each([
    [0.5, 100, 200, 1],
    [1, 200, 100, 0.5],
    [1, 100, 105, 1],
    [1, 100, 130, 1.25],
    [1, 100, 1000, 1.5],
    [1, 100, 0, 0.5],
    [1.5, 0, 100, 1.5],
  ])('zoom %s, fingers %spx to %spx gives %s', (zoom, from, to, expected) => {
    expect(pinchZoom(zoom, from, to)).toBe(expected)
  })
})
