import { describe, expect, it } from 'vitest'
import type { PaletteEntry } from '../types/palette.ts'
import { isCustomColor, needsInkTick, resolveTaskColor } from './taskColor.ts'

const palette: PaletteEntry[] = [
  { id: 'green', label: 'Green', light: { accent: '#0D9465', bg: '#E7F6F0' }, dark: { accent: '#36D399', bg: '#183635' } },
  { id: 'blue', label: 'Blue', light: { accent: '#1D6FE2', bg: '#E9F1FD' }, dark: { accent: '#60A5FA', bg: '#1F3046' } },
]

describe('resolveTaskColor', () => {
  it('maps a palette id to both theme pairs', () => {
    expect(resolveTaskColor('blue', palette)).toEqual({
      '--task-accent-light': '#1D6FE2',
      '--task-accent-dark': '#60A5FA',
      '--task-solid': 'var(--color-category-picked-blue)',
    })
  })

  it('keeps an exact colour the same in both themes', () => {
    expect(resolveTaskColor('#FF0000', palette)).toEqual({
      '--task-accent-light': '#FF0000',
      '--task-accent-dark': '#FF0000',
      '--task-solid': 'oklch(from #FF0000 min(l, 0.51) c h)',
    })
  })

  it.each([['gold'], ['red'], [null], [undefined], ['#FFF']])('leaves %s unresolved', (color) => {
    expect(resolveTaskColor(color, palette)).toEqual({})
  })

  it('leaves palette ids unresolved until the palette loads', () => {
    expect(resolveTaskColor('green', null)).toEqual({})
  })
})

describe('isCustomColor', () => {
  it('is true only for an exact #RRGGBB colour', () => {
    expect(isCustomColor('#10a36b')).toBe(true)
    expect(isCustomColor('green')).toBe(false)
  })
})

describe('needsInkTick', () => {
  it.each(['#AAB3BF', '#EEB692', '#E07B39'])('is ink on %s', (accent) => {
    expect(needsInkTick(accent)).toBe(true)
  })

  it.each(['#0D9465', '#0D8A9C', '#1D6FE2', '#7652D8', '#D6456B', '#D46622', '#5D6B82', '#000000'])('is white on %s', (accent) => {
    expect(needsInkTick(accent)).toBe(false)
  })
})
