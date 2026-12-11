export type DailyTask = {
  id?: string
  name: string
  startTime: string
  /** Server-computed from startTime + durationMinutes; never send this on create/update. */
  endTime?: string
  description?: string
  durationMinutes: number
  /** null = untouched: shown done once the task has ended (F025). */
  completed: boolean | null
  /** Palette id or #RRGGBB; server-assigned when omitted on create (specs/F005). */
  color?: string | null
  /** F017: may overlap other tasks; the server keeps the stored value when omitted. */
  overlay?: boolean
  /** F026: null/absent = uncategorised. */
  categoryId?: string | null
}

export type DailyRoutine = {
  /** Absent when the date has been peeked but never touched (nothing persisted yet). */
  id?: string
  date: string
  tasks: DailyTask[]
  /** Palette id the next auto-assigned task gets. */
  nextColor?: string
}