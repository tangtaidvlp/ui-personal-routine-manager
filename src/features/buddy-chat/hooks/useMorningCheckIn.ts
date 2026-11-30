import { useEffect, useRef } from 'react'
import { currentLocalDate } from '../../../lib/localTime.ts'
import { syncTimeZone } from '../../settings/hooks/useTimeZoneSync.ts'
import { postCheckIn } from '../api/buddyCheckIn.ts'
import type { ChatHistoryMessage } from '../types/chatHistory.ts'

/** `userId|deviceDate` of the last request in this tab: StrictMode and remounts never ask twice (F023). */
let lastKey: string | null = null

/**
 * Asks for the morning check-in when the shell mounts and when the tab becomes visible on a new device date.
 * A failure is ignored: nothing is shown and this tab does not retry that date.
 */
export function useMorningCheckIn(userId: string | undefined, onPosted: (message: ChatHistoryMessage) => void): void {
  const onPostedRef = useRef(onPosted)
  onPostedRef.current = onPosted

  useEffect(() => {
    if (!userId) return
    const request = async () => {
      const key = `${userId}|${currentLocalDate()}`
      if (key === lastKey) return
      lastKey = key
      try {
        const result = await postCheckIn(userId)
        if (result.posted) onPostedRef.current(result.message)
      } catch {
        // Nothing shown; the next date asks again.
      }
    }
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || `${userId}|${currentLocalDate()}` === lastKey) return
      void syncTimeZone(userId).then(request)
    }
    void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [userId])
}

/** Test seam: forget the last request. */
export function resetMorningCheckIn(): void {
  lastKey = null
}
