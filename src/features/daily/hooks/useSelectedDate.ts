import { useCallback, useEffect, useRef, useState } from 'react'
import { isFutureDate } from '../../reflection/utils/reflectionAvailability.ts'
import { parseDateInputValue, toDateInputValue } from '../utils/dateInput.ts'

/** When midnight passes, a user looking at "today" moves to the new today; any other day stays. */
export function followToday(selected: string, previousToday: string, currentToday: string): string {
  return selected === previousToday ? currentToday : selected
}

function msUntilNextMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
  return next.getTime() - now.getTime()
}

/** The day the Today page shows (`yyyy-MM-dd`), and how it relates to today. */
export function useSelectedDate() {
  const [todayValue, setTodayValue] = useState(() => toDateInputValue(new Date()))
  const [selectedDate, setSelectedDate] = useState(todayValue)
  const todayRef = useRef(todayValue)

  const refreshToday = useCallback(() => {
    const now = toDateInputValue(new Date())
    const previous = todayRef.current
    if (now === previous) return
    todayRef.current = now
    setTodayValue(now)
    setSelectedDate((selected) => followToday(selected, previous, now))
  }, [])

  // Re-read today at the next local midnight and when the tab comes back (a sleeping tab misses timers).
  useEffect(() => {
    const timer = setTimeout(refreshToday, msUntilNextMidnight(new Date()) + 1000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshToday()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [todayValue, refreshToday])

  const shift = (deltaDays: number) => {
    const date = parseDateInputValue(selectedDate)
    date.setDate(date.getDate() + deltaDays)
    setSelectedDate(toDateInputValue(date))
  }

  return {
    selectedDate,
    todayValue,
    isToday: selectedDate === todayValue,
    // ISO dates compare as strings. Past days can't be reset (F012 FR-005).
    isPast: selectedDate < todayValue,
    isFuture: isFutureDate(selectedDate, todayValue),
    setDate: setSelectedDate,
    shift,
    goToday: () => setSelectedDate(todayValue),
  }
}
