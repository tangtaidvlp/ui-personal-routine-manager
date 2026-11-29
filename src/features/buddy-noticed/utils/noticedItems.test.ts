import { describe, expect, it } from 'vitest'
import { formatNoticedOn, parseNoticedItems } from './noticedItems.ts'

const item = { id: 'a', kind: 'REPEATED_DROP', text: 'Run slipped.', noticedOn: '2026-11-17' }

describe('parseNoticedItems', () => {
  it('keeps valid items in order', () => {
    expect(parseNoticedItems({ items: [item, { ...item, id: 'b' }] })).toEqual([item, { ...item, id: 'b' }])
  })

  it('drops items with missing fields', () => {
    const { text: _text, ...noText } = item
    const { id: _id, ...noId } = item
    expect(parseNoticedItems({ items: [noText, noId, item] })).toEqual([item])
  })

  it('drops items with wrong types or a bad date', () => {
    expect(parseNoticedItems({ items: [{ ...item, id: 3 }, { ...item, text: '  ' }, { ...item, noticedOn: 'yesterday' }, null, 'x'] })).toEqual([])
  })

  it('gives [] for an empty list or a bad payload', () => {
    expect(parseNoticedItems({ items: [] })).toEqual([])
    for (const raw of [null, undefined, 'x', 3, {}, { items: 'no' }]) {
      expect(parseNoticedItems(raw)).toEqual([])
    }
  })
})

describe('formatNoticedOn', () => {
  it('formats day and month', () => {
    expect(formatNoticedOn('2026-11-17')).toBe('Noticed 17 Nov')
    expect(formatNoticedOn('2026-01-05')).toBe('Noticed 5 Jan')
  })

  it('copes with an unreadable date', () => {
    expect(formatNoticedOn('nope')).toBe('Noticed')
    expect(formatNoticedOn('2026-13-01')).toBe('Noticed')
  })
})
