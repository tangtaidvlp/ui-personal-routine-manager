// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetTimeZoneSync, syncTimeZone, useTimeZoneSync } from './useTimeZoneSync.ts'
import { saveTimeZone } from '../api/userSettings.ts'

vi.mock('../api/userSettings.ts', () => ({ saveTimeZone: vi.fn() }))

let zone = 'Asia/Ho_Chi_Minh'

beforeEach(() => {
  vi.clearAllMocks()
  resetTimeZoneSync()
  zone = 'Asia/Ho_Chi_Minh'
  vi.mocked(saveTimeZone).mockResolvedValue(undefined)
  vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(
    () => ({ timeZone: zone }) as Intl.ResolvedDateTimeFormatOptions,
  )
})
afterEach(() => vi.restoreAllMocks())

describe('syncTimeZone', () => {
  it('sends once and skips while unchanged', async () => {
    await syncTimeZone('u1')
    await syncTimeZone('u1')
    expect(saveTimeZone).toHaveBeenCalledTimes(1)
    expect(saveTimeZone).toHaveBeenCalledWith('u1', 'Asia/Ho_Chi_Minh')
  })

  it('resends after the device zone changes', async () => {
    await syncTimeZone('u1')
    zone = 'Europe/Paris'
    await syncTimeZone('u1')
    expect(saveTimeZone).toHaveBeenLastCalledWith('u1', 'Europe/Paris')
    expect(saveTimeZone).toHaveBeenCalledTimes(2)
  })

  it('retries after a failed send and swallows the error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(saveTimeZone).mockRejectedValueOnce(new Error('500'))
    await expect(syncTimeZone('u1')).resolves.toBeUndefined()
    await syncTimeZone('u1')
    expect(saveTimeZone).toHaveBeenCalledTimes(2)
  })

  it('sends again after resetTimeZoneSync', async () => {
    await syncTimeZone('u1')
    resetTimeZoneSync()
    await syncTimeZone('u1')
    expect(saveTimeZone).toHaveBeenCalledTimes(2)
  })
})

describe('useTimeZoneSync', () => {
  it('syncs when the tab becomes visible and stops after unmount', async () => {
    const { unmount } = renderHook(() => useTimeZoneSync('u1'))
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(saveTimeZone).toHaveBeenCalledTimes(1))
    unmount()
    zone = 'Europe/Paris'
    document.dispatchEvent(new Event('visibilitychange'))
    expect(saveTimeZone).toHaveBeenCalledTimes(1)
  })
})
