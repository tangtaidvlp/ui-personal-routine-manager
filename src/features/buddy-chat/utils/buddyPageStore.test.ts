// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { currentBuddyPage, setBuddyPage, useBuddyPage } from './buddyPageStore.ts'
import type { BuddyPage } from '../types/buddyPage.ts'

afterEach(() => setBuddyPage({ kind: 'OTHER' }))

describe('buddyPageStore', () => {
  it('defaults to OTHER and returns what was set', () => {
    expect(currentBuddyPage()).toEqual({ kind: 'OTHER' })
    setBuddyPage({ kind: 'PERSONAL_TARGET' })
    expect(currentBuddyPage()).toEqual({ kind: 'PERSONAL_TARGET' })
  })

  it('useBuddyPage sets the page, follows changes and resets on unmount', () => {
    const { rerender, unmount } = renderHook(({ page }: { page: BuddyPage }) => useBuddyPage(page), {
      initialProps: { page: { kind: 'TODAY', date: '2026-12-04' } as BuddyPage },
    })
    expect(currentBuddyPage()).toEqual({ kind: 'TODAY', date: '2026-12-04' })
    rerender({ page: { kind: 'TODAY', date: '2026-12-05' } })
    expect(currentBuddyPage()).toEqual({ kind: 'TODAY', date: '2026-12-05' })
    unmount()
    expect(currentBuddyPage()).toEqual({ kind: 'OTHER' })
  })
})
