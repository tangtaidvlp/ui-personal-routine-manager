// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { isTextEntry, undoShortcutFor } from './undoShortcut.ts'

const keys = (key: string, mods: Partial<Record<'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey', boolean>> = {}) => ({
  key, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...mods,
})

describe('undoShortcutFor', () => {
  it('undoes with Cmd+Z and Ctrl+Z', () => {
    expect(undoShortcutFor(keys('z', { metaKey: true }))).toBe('undo')
    expect(undoShortcutFor(keys('z', { ctrlKey: true }))).toBe('undo')
  })

  it('redoes with Shift+Z and with Y', () => {
    expect(undoShortcutFor(keys('Z', { metaKey: true, shiftKey: true }))).toBe('redo')
    expect(undoShortcutFor(keys('z', { metaKey: true, shiftKey: true }))).toBe('redo')
    expect(undoShortcutFor(keys('z', { ctrlKey: true, shiftKey: true }))).toBe('redo')
    expect(undoShortcutFor(keys('y', { metaKey: true }))).toBe('redo')
    expect(undoShortcutFor(keys('y', { ctrlKey: true }))).toBe('redo')
  })

  it('ignores Alt, a missing modifier, Shift+Y and other keys', () => {
    expect(undoShortcutFor(keys('z', { metaKey: true, altKey: true }))).toBeNull()
    expect(undoShortcutFor(keys('z'))).toBeNull()
    expect(undoShortcutFor(keys('y', { ctrlKey: true, shiftKey: true }))).toBeNull()
    expect(undoShortcutFor(keys('a', { metaKey: true }))).toBeNull()
  })
})

describe('isTextEntry', () => {
  const input = (type: string) => Object.assign(document.createElement('input'), { type })

  it.each(['text', 'email', 'time', 'number'])('is true for input %s', (type) => {
    expect(isTextEntry(input(type))).toBe(true)
  })

  it.each(['checkbox', 'radio', 'button', 'submit', 'range', 'color'])('is false for input %s', (type) => {
    expect(isTextEntry(input(type))).toBe(false)
  })

  it('is true for textarea, select and contenteditable (also inside one)', () => {
    expect(isTextEntry(document.createElement('textarea'))).toBe(true)
    expect(isTextEntry(document.createElement('select'))).toBe(true)
    const editable = document.createElement('div')
    editable.setAttribute('contenteditable', 'true')
    const child = document.createElement('span')
    editable.append(child)
    expect(isTextEntry(editable)).toBe(true)
    expect(isTextEntry(child)).toBe(true)
  })

  it('is false for buttons, divs and null', () => {
    expect(isTextEntry(document.createElement('button'))).toBe(false)
    expect(isTextEntry(document.createElement('div'))).toBe(false)
    expect(isTextEntry(null)).toBe(false)
  })
})
