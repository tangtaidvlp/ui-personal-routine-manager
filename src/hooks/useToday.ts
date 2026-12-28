import { useCallback, useEffect, useRef, useState } from 'react'
import { currentLocalDate } from '../lib/localTime.ts'

function msUntilNextMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

/** The local calendar day (`yyyy-MM-dd`), updated after midnight. `onNewDay` runs when it changes. */
export function useToday(onNewDay?: (previous: string, current: string) => void): string {
  const [today, setToday] = useState(() => currentLocalDate())
  const todayRef = useRef(today)
  const onNewDayRef = useRef(onNewDay)
  onNewDayRef.current = onNewDay

  const refresh = useCallback(() => {
    const current = currentLocalDate()
    const previous = todayRef.current
    if (current === previous) return
    todayRef.current = current
    setToday(current)
    onNewDayRef.current?.(previous, current)
  }, [])

  // Re-read today at the next local midnight and when the tab comes back (a sleeping tab misses timers).
  useEffect(() => {
    const timer = setTimeout(refresh, msUntilNextMidnight(new Date()) + 1000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [today, refresh])

  return today
}
