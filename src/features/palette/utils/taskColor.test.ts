import { describe, expect, it } from 'vitest'
import type { PaletteEntry } from '../types/palette.ts'
import { isCustomColor, needsInkTick, resolveTaskColor } from './taskColor.ts'

const palette: PaletteEntry[] = [
  { id: 'green', label: 'Green', light: { accent: '#10A36B', bg: '#E3F5EE' }, dark: { accent: '#34C98E', bg: '#1B3836' } },
  { id: 'blue', label: 'Blue', light: { accent: '#1A6FD4', bg: '#E8F1FC' }, dark: { accent: '#5B9DF0', bg: '#213145' } },
]

describe('resolveTaskColor', () => {
  it('maps a palette id to both theme pairs', () => {
    expect(resolveTaskColor('blue', palette)).toEqual({
      '--task-accent-light': '#1A6FD4',
      '--task-bg-light': '#E8F1FC',
      '--task-accent-dark': '#5B9DF0',
      '--task-bg-dark': '#213145',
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

  it.each(['#10A36B', '#1A6FD4', '#6F7E94', '#D94A6A', '#7C5CD6', '#000000'])('is white on %s', (accent) => {
    expect(needsInkTick(accent)).toBe(false)
  })
})
