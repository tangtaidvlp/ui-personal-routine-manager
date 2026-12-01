import { useEffect } from 'react'
import { deviceTimeZone, shouldSendTimeZone } from '../../../lib/timeZone.ts'
import { saveTimeZone } from '../api/userSettings.ts'

/** The zone the server last accepted; cleared on sign-out. */
let lastSent: string | null = null

/** Sends the device time zone when it is new or changed. A failure is logged and ignored. */
export async function syncTimeZone(userId: string): Promise<void> {
  const current = deviceTimeZone()
  if (!shouldSendTimeZone(current, lastSent)) return
  try {
    await saveTimeZone(userId, current)
    lastSent = current
  } catch (error) {
    console.error('Time zone sync failed', error)
  }
}

export function resetTimeZoneSync(): void {
  lastSent = null
}

/** Re-sends the zone whenever the tab becomes visible again (the device may have travelled). */
export function useTimeZoneSync(userId: string | undefined): void {
  useEffect(() => {
    if (!userId) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncTimeZone(userId)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [userId])
}
