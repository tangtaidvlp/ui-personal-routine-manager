// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { syncTimeZone } from '../../settings/hooks/useTimeZoneSync.ts'
import { postCheckIn } from '../api/buddyCheckIn.ts'
import { resetMorningCheckIn, useMorningCheckIn } from './useMorningCheckIn.ts'

vi.mock('../api/buddyCheckIn.ts')
vi.mock('../../settings/hooks/useTimeZoneSync.ts', () => ({ syncTimeZone: vi.fn() }))

const post = vi.mocked(postCheckIn)
const sync = vi.mocked(syncTimeZone)
const message = { seq: 41, role: 'assistant' as const, content: 'Morning!', createdAt: '2026-12-01T00:00:00Z' }

function becomeVisible() {
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 1, 8, 0))
  resetMorningCheckIn()
  post.mockReset().mockResolvedValue({ posted: false })
  sync.mockReset().mockResolvedValue(undefined)
})

afterEach(() => vi.useRealTimers())

describe('useMorningCheckIn', () => {
  it('asks once on mount, also under StrictMode', async () => {
    renderHook(() => useMorningCheckIn('u1', vi.fn()), { wrapper: StrictMode })
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    expect(post).toHaveBeenCalledWith('u1')
  })

  it('hands a posted message over once, even after a StrictMode remount', async () => {
    post.mockResolvedValue({ posted: true, message })
    const onPosted = vi.fn()
    renderHook(() => useMorningCheckIn('u1', onPosted), { wrapper: StrictMode })
    await waitFor(() => expect(onPosted).toHaveBeenCalledTimes(1))
    expect(onPosted).toHaveBeenCalledWith(message)
  })

  it('does nothing when not posted or when the request fails', async () => {
    const onPosted = vi.fn()
    post.mockRejectedValue(new Error('down'))
    renderHook(() => useMorningCheckIn('u1', onPosted))
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    await Promise.resolve()
    expect(onPosted).not.toHaveBeenCalled()
  })

  it('does not ask again when the tab shows on the same date', async () => {
    renderHook(() => useMorningCheckIn('u1', vi.fn()))
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    becomeVisible()
    await Promise.resolve()
    expect(post).toHaveBeenCalledTimes(1)
    expect(sync).not.toHaveBeenCalled()
  })

  it('on a new date syncs the time zone, then asks', async () => {
    renderHook(() => useMorningCheckIn('u1', vi.fn()))
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    vi.setSystemTime(new Date(2026, 11, 2, 7, 0))
    becomeVisible()
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2))
    expect(sync).toHaveBeenCalledWith('u1')
    expect(sync.mock.invocationCallOrder[0]).toBeLessThan(post.mock.invocationCallOrder[1])
  })

  it('asks again for another user id', async () => {
    const { rerender } = renderHook(({ id }) => useMorningCheckIn(id, vi.fn()), { initialProps: { id: 'u1' } })
    await waitFor(() => expect(post).toHaveBeenCalledTimes(1))
    rerender({ id: 'u2' })
    await waitFor(() => expect(post).toHaveBeenCalledTimes(2))
    expect(post).toHaveBeenLastCalledWith('u2')
  })
})
