/** "01/01/27"; empty for a missing or broken date. */
export function formatDayMonthYear(date: Date): string {
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: '2-digit' })
}
