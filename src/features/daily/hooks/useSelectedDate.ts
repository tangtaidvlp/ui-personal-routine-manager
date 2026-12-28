import { useState } from 'react'
import { useToday } from '../../../hooks/useToday.ts'
import { isFutureDate } from '../../reflection/utils/reflectionAvailability.ts'
import { parseDateInputValue, toDateInputValue } from '../utils/dateInput.ts'

/** When midnight passes, a user looking at "today" moves to the new today; any other day stays. */
export function followToday(selected: string, previousToday: string, currentToday: string): string {
  return selected === previousToday ? currentToday : selected
}

/** The day the Today page shows (`yyyy-MM-dd`), and how it relates to today. */
export function useSelectedDate() {
  const [selectedDate, setSelectedDate] = useState(() => toDateInputValue(new Date()))
  const todayValue = useToday((previous, current) => setSelectedDate((selected) => followToday(selected, previous, current)))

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
