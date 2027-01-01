import { parseDateInputValue, toDateInputValue } from '../../daily/utils/dateInput.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import type { Analytics, AnalyticsDay, AnalyticsRange, CategoryMinutes, WeekdayRate } from '../types/analytics.ts'

export type TrustBar = { label: string; value: number; total: number; count: string }
export type StoryRow = { title: string; detail: string; canPlanToday?: boolean }
/** One bar: `size` sets its height against the others, `parts` fill it from the bottom. */
export type Column = { key: string; label: string; size: number; text: string; summary: string; parts: { id: string | null; amount: number }[] }
type TimeCategory = { id: string | null; name: string; color: string | null; time: string }

export type AnalyticsStory = {
  trust: { note: string; bars: TrustBar[] }
  praise: { note: string; rows: StoryRow[] }
  issues: StoryRow[]
  week: { title: string; note: string; columns: Column[] }
  time: { note: string; columns: Column[]; categories: TimeCategory[] } | null
}

// Below this share of days opened, the figures say too little to praise anything but the start.
const ENOUGH_USE_PERCENT = 55
const DROPPED_DAYS_WORTH_NOTING = 2
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const weekday = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short' })
/** "Thu 03/12": day/month. */
const dayLabel = (date: string) => `${weekday(date)} ${date.slice(8)}/${date.slice(5, 7)}`
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
const sum = <T>(items: T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0)
const weekdayPlural = ({ day }: WeekdayRate) => `${day.charAt(0)}${day.slice(1).toLowerCase()}s`

type Period = { key: string; label: string; days: AnalyticsDay[] }

/** The seven dates ending on `last`, oldest first. */
function weekUntil(last: string): string[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = parseDateInputValue(last)
    date.setDate(date.getDate() - 6 + index)
    return toDateInputValue(date)
  })
}

/** A week is shown day by day, also the days before the account existed, which the API leaves out; a month is added up per weekday. */
function periods({ days, to }: Analytics, range: AnalyticsRange): Period[] {
  if (range === 7) return weekUntil(to).map((date) => ({ key: date, label: dayLabel(date), days: days.filter((day) => day.date === date) }))
  return WEEKDAYS.map((label) => ({ key: label, label, days: days.filter((day) => weekday(day.date) === label) }))
}

function weekColumn({ key, label, days }: Period, range: AnalyticsRange): Column {
  const done = sum(days, (day) => day.done)
  const planned = done + sum(days, (day) => day.dropped)
  if (planned === 0) {
    const reason = days.some((day) => day.status === 'PLANNED') ? 'no tasks' : 'no plan'
    return { key, label, size: 0, text: '–', summary: `${label}: ${reason}`, parts: [] }
  }
  const counted = `${done} of ${planned}`
  const percent = `${Math.round((100 * done) / planned)}%`
  return {
    key,
    label,
    size: planned,
    text: range === 7 ? counted : percent,
    summary: range === 7 ? `${label}: ${counted} done` : `${label}: ${percent} done, ${counted}`,
    parts: [{ id: 'done', amount: done }],
  }
}

function timeColumn({ key, label, days }: Period, categories: TimeCategory[]): Column {
  const spent: CategoryMinutes[] = days.flatMap((day) => day.categories ?? [])
  const parts = categories
    .map(({ id, name }) => ({ id, name, amount: sum(spent.filter((entry) => entry.categoryId === id), (entry) => entry.minutes) }))
    .filter((part) => part.amount > 0)
  const size = sum(parts, (part) => part.amount)
  const said = parts.map((part) => `${part.name} ${formatDuration(part.amount)}`).join(', ')
  return { key, label, size, text: size ? formatDuration(size) : '–', summary: `${label}: ${said || 'nothing'}`, parts }
}

function weekNote({ done, dropped, completionRate: rate, previousCompletionRate: before }: Analytics): string {
  if (rate === null) return 'No tasks planned.'
  const change = before === null ? '' : `, ${rate > before ? 'up from' : rate < before ? 'down from' : 'same as'} ${before}%`
  return `${done} of ${plural(done + dropped, 'task')} done. That’s ${rate}%${change}.`
}

function praiseRows(data: Analytics, range: AnalyticsRange, isEnough: boolean, plannedDays: number): StoryRow[] {
  if (!isEnough) {
    if (plannedDays === 0) return []
    return [{ title: 'You made a start', detail: `Planned ${plural(plannedDays, 'day')}. A few more and you’ll see what you keep up.` }]
  }
  const { alwaysDone, completionRate: rate, previousCompletionRate: before, bestWeekday, hardestWeekday } = data
  const rows: StoryRow[] = alwaysDone.map((item) => ({ title: item.name, detail: `Done ${item.planned} of ${plural(item.planned, 'day')}.` }))
  if (rate !== null && before !== null && rate > before) {
    rows.push({ title: 'You’re finishing more', detail: `${rate}% of your tasks, up from ${before}%.` })
  }
  // A week has each weekday once, too little to compare; equal rates mean none is better.
  if (range === 30 && bestWeekday && hardestWeekday && bestWeekday.completionRate > hardestWeekday.completionRate) {
    rows.push({ title: `${weekdayPlural(bestWeekday)} go best`, detail: `${bestWeekday.completionRate}% of tasks done.` })
  }
  return rows
}

function issueRows({ mostDropped, noPlanDays, bestWeekday, hardestWeekday }: Analytics, range: AnalyticsRange): StoryRow[] {
  const rows: StoryRow[] = mostDropped
    .filter((item) => item.dropped >= DROPPED_DAYS_WORTH_NOTING)
    .map((item) => ({ title: item.name, detail: `Skipped ${item.dropped} of ${plural(item.planned, 'day')}.` }))
  if (noPlanDays > 0) {
    rows.push({ title: `${plural(noPlanDays, 'day')} without a plan`, detail: 'Planning the evening before takes a minute.', canPlanToday: true })
  }
  if (range === 30 && bestWeekday && hardestWeekday && bestWeekday.completionRate > hardestWeekday.completionRate) {
    rows.push({
      title: `${weekdayPlural(hardestWeekday)} are your hardest day`,
      detail: `${hardestWeekday.completionRate}% of tasks done. Try planning fewer.`,
    })
  }
  return rows
}

/** Every sentence and sum on the Analytics page. Call only when `data.finishedDays > 0`. */
export function analyticsStory(data: Analytics, range: AnalyticsRange): AnalyticsStory {
  const { finishedDays, appUseDays, noPlanDays, categoryTotals = [] } = data
  const plannedDays = finishedDays - noPlanDays
  const isEnough = appUseDays * 100 >= finishedDays * ENOUGH_USE_PERCENT
  const shown = periods(data, range)
  const categories: TimeCategory[] = categoryTotals.map((total) => ({
    id: total.categoryId,
    name: total.categoryId === null ? 'No category' : total.name,
    color: total.color,
    time: formatDuration(total.minutes),
  }))
  const dayBar = (label: string, value: number): TrustBar => ({ label, value, total: finishedDays, count: `${value} of ${plural(finishedDays, 'day')}` })

  return {
    trust: {
      note: !isEnough
        ? 'Too little to go on yet.'
        : finishedDays === 1
          ? 'Your last day on Milos.'
          : `Your last ${finishedDays} days on Milos.`,
      bars: [dayBar('Opened Milos', appUseDays), dayBar('Made a plan', plannedDays)],
    },
    praise: {
      note: !isEnough ? 'Every plan counts.' : range === 7 ? 'What you kept up this week.' : 'What you kept up in these 30 days.',
      rows: praiseRows(data, range, isEnough, plannedDays),
    },
    issues: issueRows(data, range),
    week: {
      title: range === 7 ? 'Your week' : 'Your usual week',
      note: weekNote(data),
      columns: shown.map((period) => weekColumn(period, range)),
    },
    time: categories.length
      ? {
          note: `${formatDuration(sum(categoryTotals, (total) => total.minutes))} of finished tasks.`,
          columns: shown.map((period) => timeColumn(period, categories)),
          categories,
        }
      : null,
  }
}
