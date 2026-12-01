// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ChatHistoryMessage } from '../types/chatHistory.ts'
import { appendIfNew, publishBuddyMessage, subscribeBuddyMessages, useBuddyMessages } from './buddyMessages.ts'
import type { ChatItem } from './chatHistory.ts'

const msg = (seq: number): ChatHistoryMessage => ({ seq, role: 'assistant', content: `m${seq}`, createdAt: '2026-12-01T00:00:00Z' })
const item = (seq?: number): ChatItem => ({ id: seq === undefined ? 'live' : `h-${seq}`, seq, role: 'bot', text: 't', isError: false })

describe('publish / subscribe', () => {
  it('delivers to subscribers until they unsubscribe', () => {
    const fn = vi.fn()
    const off = subscribeBuddyMessages(fn)
    publishBuddyMessage(msg(1))
    off()
    publishBuddyMessage(msg(2))
    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenCalledWith(msg(1))
  })

  it('the hook uses the latest handler and stops on unmount', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender, unmount } = renderHook(({ h }) => useBuddyMessages(h), { initialProps: { h: first } })
    rerender({ h: second })
    publishBuddyMessage(msg(3))
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledTimes(1)
    unmount()
    publishBuddyMessage(msg(4))
    expect(second).toHaveBeenCalledTimes(1)
  })
})

describe('appendIfNew', () => {
  it('is a no-op when the seq is already there', () => {
    const thread = [item(), item(41)]
    expect(appendIfNew(thread, msg(41))).toBe(thread)
  })

  it('appends a newer message', () => {
    const result = appendIfNew([item(), item(41)], msg(42))
    expect(result.map((i) => i.seq)).toEqual([undefined, 41, 42])
    expect(result[2].text).toBe('m42')
  })

  it('keeps seq order', () => {
    expect(appendIfNew([item(), item(40), item(43)], msg(42)).map((i) => i.seq)).toEqual([undefined, 40, 42, 43])
  })
})
