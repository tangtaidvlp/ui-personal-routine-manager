import { parseDateInputValue } from '../../daily/utils/dateInput.ts'

export const dayLabel = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

// Built by hand: en-GB toLocaleDateString pads to "06/12".
export const dayMonth = (date: string) => {
  const d = parseDateInputValue(date)
  return `${d.getDate()}/${d.getMonth() + 1}`
}

export const weekday = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short' })
