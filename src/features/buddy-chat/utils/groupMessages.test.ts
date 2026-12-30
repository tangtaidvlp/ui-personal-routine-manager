import { describe, expect, it } from 'vitest'
import type { ChatItem } from './chatHistory.ts'
import { groupMessages } from './groupMessages.ts'

const now = new Date(2026, 11, 29, 12, 0)
const at = (day: number, hours: number, minutes: number) => new Date(2026, 11, day, hours, minutes).toISOString()
const item = (id: string, role: ChatItem['role'], sentAt?: string): ChatItem => ({ id, role, text: id, isError: false, sentAt })

/** `[08:05]` for a label; `id<>` marks the first (<) and last (>) bubble of a group. */
const draw = (items: ChatItem[]) =>
  groupMessages(items, now).map((row) =>
    row.kind === 'time' ? `[${row.label}]` : `${row.item.id}${row.isFirst ? '<' : ''}${row.isLast ? '>' : ''}`,
  )

describe('groupMessages', () => {
  it('returns nothing for an empty thread', () => {
    expect(draw([])).toEqual([])
  })

  it('keeps the greeting first without a time and groups by side', () => {
    const items = [item('hi', 'bot'), item('a', 'bot', at(29, 8, 5)), item('b', 'bot', at(29, 8, 6)), item('c', 'user', at(29, 8, 7))]
    expect(draw(items)).toEqual(['hi<>', '[08:05]', 'a<', 'b>', 'c<>'])
  })

  it('breaks a group at 15 minutes, not before', () => {
    const items = [item('a', 'user', at(29, 8, 0)), item('b', 'user', at(29, 8, 14)), item('c', 'user', at(29, 8, 29))]
    expect(draw(items)).toEqual(['[08:00]', 'a<', 'b>', '[08:29]', 'c<>'])
  })

  it('labels a new day, with the date when not today', () => {
    const items = [item('a', 'bot', at(27, 23, 59)), item('b', 'bot', at(28, 0, 1)), item('c', 'bot', at(29, 0, 2))]
    expect(draw(items)).toEqual(['[27 Dec 23:59]', 'a<>', '[Yesterday 00:01]', 'b<>', '[00:02]', 'c<>'])
  })

  it('gives a message with a malformed time no label', () => {
    expect(draw([item('a', 'bot', 'soon')])).toEqual(['a<>'])
  })
})
