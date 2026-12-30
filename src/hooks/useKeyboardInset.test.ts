import { describe, expect, it } from 'vitest'
import { keyboardInset } from './useKeyboardInset.ts'

describe('keyboardInset', () => {
  it('is zero without a keyboard', () => {
    expect(keyboardInset(844, { height: 844, offsetTop: 0, scale: 1 })).toBe(0)
  })

  it('is the covered height, less what the page was scrolled up', () => {
    expect(keyboardInset(844, { height: 553, offsetTop: 0, scale: 1 })).toBe(291)
    expect(keyboardInset(844, { height: 553.4, offsetTop: 100, scale: 1 })).toBe(191)
  })

  it('is never negative', () => {
    expect(keyboardInset(800, { height: 844, offsetTop: 0, scale: 1 })).toBe(0)
  })

  it('ignores a pinch zoom', () => {
    expect(keyboardInset(844, { height: 422, offsetTop: 0, scale: 2 })).toBe(0)
  })
})
