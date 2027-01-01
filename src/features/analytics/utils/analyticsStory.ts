import { parseDateInputValue, toDateInputValue } from '../../daily/utils/dateInput.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import type { Analytics, AnalyticsDay, AnalyticsRange, CategoryMinutes, WeekdayRate } from '../types/analytics.ts'

export type TrustBar = { label: string; value: number; total: number; count: string }
export type StoryRow = { title: string; detail: string; canPlanToday?: boolean }
/** One day's bar: `size` sets its height against the others, `parts` fill it from the bottom. Only `summary` always names the day. */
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

const weekday = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { weekday: 'short' })
/** "03/12" */
const dayMonth = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`
const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
const sum = <T>(items: T[], pick: (item: T) => number) => items.reduce((total, item) => total + pick(item), 0)
const weekdayPlural = ({ day }: WeekdayRate) => `${day.charAt(0)}${day.slice(1).toLowerCase()}s`

/** `name` says the day in full, `label` is what fits under its bar. */
type ChartDay = { date: string; name: string; label: string; day?: AnalyticsDay }

/** Every date of the range up to `to`, oldest first, also those before the account existed, which the API leaves out. */
function chartDays({ days, to }: Analytics, range: AnalyticsRange): ChartDay[] {
  return Array.from({ length: range }, (_, index) => {
    const shown = parseDateInputValue(to)
    const daysAgo = range - 1 - index
    shown.setDate(shown.getDate() - daysAgo)
    const date = toDateInputValue(shown)
    const name = `${weekday(date)} ${dayMonth(date)}`
    // 30 bars are too narrow for a label each: one a week, counted back from the last day.
    const label = range === 7 ? name : daysAgo % 7 === 0 ? dayMonth(date) : ''
    return { date, name, label, day: days.find((day) => day.date === date) }
  })
}

function weekColumn({ date, name, label, day }: ChartDay): Column {
  const done = day?.done ?? 0
  const planned = done + (day?.dropped ?? 0)
  if (planned === 0) {
    const reason = day?.status === 'PLANNED' ? 'no tasks' : 'no plan'
    return { key: date, label, size: 0, text: '–', summary: `${name}: ${reason}`, parts: [] }
  }
  const text = `${done} of ${planned}`
  return { key: date, label, size: planned, text, summary: `${name}: ${text} done`, parts: [{ id: 'done', amount: done }] }
}

function timeColumn({ date, name, label, day }: ChartDay, categories: TimeCategory[]): Column {
  const spent: CategoryMinutes[] = day?.categories ?? []
  const parts = categories
    .map((category) => ({ id: category.id, name: category.name, amount: spent.find((entry) => entry.categoryId === category.id)?.minutes ?? 0 }))
    .filter((part) => part.amount > 0)
  const size = sum(parts, (part) => part.amount)
  const said = parts.map((part) => `${part.name} ${formatDuration(part.amount)}`).join(', ')
  return { key: date, label, size, text: size ? formatDuration(size) : '–', summary: `${name}: ${said || 'nothing'}`, parts }
}

function weekNote({ done, dropped, completionRate: rate, previousCompletionRate: before }: Analytics, range: AnalyticsRange): string {
  if (rate === null) return 'No tasks planned.'
  const change = before === null ? '' : `, ${rate > before ? 'up from' : rate < before ? 'down from' : 'same as'} ${before}%`
  const howToRead = range === 7 ? '' : ' Each bar is one day; the filled part is what you finished.'
  return `${done} of ${plural(done + dropped, 'task')} done. That’s ${rate}%${change}.${howToRead}`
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
  const shown = chartDays(data, range)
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
      title: range === 7 ? 'Your week' : 'Your last 30 days',
      note: weekNote(data, range),
      columns: shown.map(weekColumn),
    },
    time: categories.length
      ? {
          note: `${formatDuration(sum(categoryTotals, (total) => total.minutes))} of finished tasks.${range === 7 ? '' : ' Each bar is one day.'}`,
          columns: shown.map((day) => timeColumn(day, categories)),
          categories,
        }
      : null,
  }
}
