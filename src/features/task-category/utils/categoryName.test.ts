import { describe, expect, it } from 'vitest'
import { categoryName } from './categoryName.ts'

const categories = [{ id: 'a', name: 'Health', includes: null, purpose: null, color: 'blue' }]

describe('categoryName', () => {
  it('finds the name by id', () => expect(categoryName(categories, 'a')).toBe('Health'))
  it('is null for no id, unknown id or no list', () => {
    expect(categoryName(categories, null)).toBeNull()
    expect(categoryName(categories, undefined)).toBeNull()
    expect(categoryName(categories, 'zzz')).toBeNull()
    expect(categoryName(undefined, 'a')).toBeNull()
  })
})
