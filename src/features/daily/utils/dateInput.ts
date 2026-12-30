const MINUTES_PER_DAY = 1440

/** A local date as `yyyy-MM-dd`, the value of an `<input type="date">`. */
export function toDateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = (date.getMonth() + 1).toString().padStart(2, '0')
  const day = date.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** `yyyy-MM-dd` to a local Date at midnight. */
export function parseDateInputValue(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Whole calendar days from `from` to `to` (both `yyyy-MM-dd`); round absorbs the DST hour. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDateInputValue(to).getTime() - parseDateInputValue(from).getTime()) / (MINUTES_PER_DAY * 60000))
}
