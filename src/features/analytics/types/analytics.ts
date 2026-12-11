/** Mirrors specs/F025-usage-analytics/contracts/analytics-api.md. */

export type AnalyticsRange = 7 | 30

export type CategoryMinutes = { categoryId: string | null; minutes: number }
export type CategoryTotal = CategoryMinutes & { name: string; color: string | null }

export type AnalyticsDay = {
  date: string
  status: 'PLANNED' | 'NO_PLAN'
  done: number
  dropped: number
  categories?: CategoryMinutes[] // F026; absent on an older backend
}

export type DroppedItem = { name: string; dropped: number; planned: number }
export type DoneItem = { name: string; planned: number }
export type WeekdayRate = { day: string; completionRate: number }

export type Analytics = {
  from: string
  to: string
  finishedDays: number
  completionRate: number | null
  previousCompletionRate: number | null
  done: number
  dropped: number
  noPlanDays: number
  appUseDays: number
  categoryTotals?: CategoryTotal[] // F026; absent on an older backend
  days: AnalyticsDay[]
  mostDropped: DroppedItem[]
  alwaysDone: DoneItem[]
  bestWeekday: WeekdayRate | null
  hardestWeekday: WeekdayRate | null
}
