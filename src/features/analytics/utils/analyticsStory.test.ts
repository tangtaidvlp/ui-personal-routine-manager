import { describe, expect, it } from 'vitest'
import type { Analytics, AnalyticsDay, AnalyticsRange } from '../types/analytics.ts'
import { analyticsStory } from './analyticsStory.ts'

// 2026-12-01 is a Tuesday.
const dayAt = (index: number, done: number, dropped: number): AnalyticsDay => ({
  date: `2026-12-${String(index + 1).padStart(2, '0')}`,
  status: done + dropped ? 'PLANNED' : 'NO_PLAN',
  done,
  dropped,
  categories: done ? [{ categoryId: 'work', minutes: done * 60 }, { categoryId: null, minutes: 15 }] : [],
})

const answer = (days: AnalyticsDay[], overrides: Partial<Analytics> = {}): Analytics => ({
  from: days[0].date,
  to: days[days.length - 1].date,
  finishedDays: days.length,
  completionRate: 78,
  previousCompletionRate: 70,
  done: 25,
  dropped: 7,
  noPlanDays: days.filter((day) => day.status === 'NO_PLAN').length,
  appUseDays: days.length,
  days,
  mostDropped: [{ name: 'Workout', dropped: 4, planned: 6 }],
  alwaysDone: [{ name: 'Reading', planned: 5 }],
  bestWeekday: null,
  hardestWeekday: null,
  categoryTotals: [
    { categoryId: 'work', name: 'Work & Study', color: 'blue', minutes: 1500 },
    { categoryId: null, name: 'No category', color: null, minutes: 90 },
  ],
  ...overrides,
})

const week = [[5, 1], [4, 2], [6, 0], [2, 3], [3, 0], [0, 0], [5, 1]].map(([done, dropped], i) => dayAt(i, done, dropped))
const month = Array.from({ length: 30 }, (_, i) => dayAt(i, 3, 1))
const allText = (data: Analytics, range: AnalyticsRange) => JSON.stringify(analyticsStory(data, range))

describe('analyticsStory', () => {
  it('tells a full week day by day', () => {
    const story = analyticsStory(answer(week), 7)
    expect(story.trust.note).toBe('Your last 7 days on Milos.')
    expect(story.trust.bars.map((bar) => `${bar.label}: ${bar.count}`)).toEqual(['Opened Milos: 7 of 7 days', 'Made a plan: 6 of 7 days'])
    expect(story.praise.rows).toEqual([
      { title: 'Reading', detail: 'Done 5 of 5 days.' },
      { title: 'You’re finishing more', detail: '78% of your tasks, up from 70%.' },
    ])
    expect(story.issues.map((row) => row.title)).toEqual(['Workout', '1 day without a plan'])
    expect(story.week.note).toBe('25 of 32 tasks done. That’s 78%, up from 70%.')
    expect(story.week.columns.map((column) => column.text)).toEqual(['5 of 6', '4 of 6', '6 of 6', '2 of 5', '3 of 3', '–', '5 of 6'])
    expect(story.week.columns[5].summary).toBe('Sun 06/12: no plan')
    expect(story.time?.note).toBe('26h 30m of finished tasks.')
    expect(story.time?.columns[0].summary).toBe('Tue 01/12: Work & Study 5h, No category 15m')
    expect(story.time?.columns[5]).toMatchObject({ text: '–', summary: 'Sun 06/12: nothing' })
  })

  it('shows seven labelled days for a newer account too', () => {
    const { columns } = analyticsStory(answer([dayAt(2, 11, 2)]), 7).week
    expect(columns.map((column) => column.label)).toEqual(['Fri 27/11', 'Sat 28/11', 'Sun 29/11', 'Mon 30/11', 'Tue 01/12', 'Wed 02/12', 'Thu 03/12'])
    expect(columns.map((column) => column.text)).toEqual(['–', '–', '–', '–', '–', '–', '11 of 13'])
  })

  it('shows 30 days one by one, with a date a week, and names the best and hardest weekdays', () => {
    const story = analyticsStory(
      answer(month, { bestWeekday: { day: 'MONDAY', completionRate: 90 }, hardestWeekday: { day: 'FRIDAY', completionRate: 45 } }),
      30,
    )
    expect(story.week.title).toBe('Your last 30 days')
    expect(story.week.note).toContain('Each bar is one day')
    expect(story.week.columns).toHaveLength(30)
    expect(story.week.columns.map((column) => column.label).filter(Boolean)).toEqual(['02/12', '09/12', '16/12', '23/12', '30/12'])
    expect(story.week.columns[0]).toMatchObject({ size: 4, label: '', summary: 'Tue 01/12: 3 of 4 done' })
    expect(story.time?.columns[29].summary).toBe('Wed 30/12: Work & Study 3h, No category 15m')
    expect(story.praise.rows.at(-1)).toEqual({ title: 'Mondays go best', detail: '90% of tasks done.' })
    expect(story.issues.at(-1)).toEqual({ title: 'Fridays are your hardest day', detail: '45% of tasks done. Try planning fewer.' })
  })

  it('names no weekday when all weekdays are equal', () => {
    const same = { day: 'MONDAY', completionRate: 75 }
    expect(allText(answer(month, { bestWeekday: same, hardestWeekday: same }), 30)).not.toContain('Mondays')
  })

  it('does not compare weekdays over a single week', () => {
    const rates = { bestWeekday: { day: 'MONDAY', completionRate: 90 }, hardestWeekday: { day: 'FRIDAY', completionRate: 45 } }
    expect(allText(answer(week, rates), 7)).not.toMatch(/Mondays|Fridays/)
  })

  it('praises only the start when the app was opened on under 55% of the days', () => {
    const sparse = answer([...week.slice(0, 5).map((_, i) => dayAt(i, 0, 0)), dayAt(5, 2, 0), dayAt(6, 2, 0)], { appUseDays: 2 })
    const story = analyticsStory(sparse, 7)
    expect(story.trust.note).toBe('Too little to go on yet.')
    expect(story.praise).toEqual({
      note: 'Every plan counts.',
      rows: [{ title: 'You made a start', detail: 'Planned 2 days. A few more and you’ll see what you keep up.' }],
    })
    expect(story.issues).toContainEqual({ title: '5 days without a plan', detail: 'Planning the evening before takes a minute.', canPlanToday: true })
  })

  it('draws the line at 55%', () => {
    const twenty = Array.from({ length: 20 }, (_, i) => dayAt(i, 1, 0))
    expect(analyticsStory(answer(twenty, { appUseDays: 11 }), 30).praise.note).not.toBe('Every plan counts.')
    expect(analyticsStory(answer(twenty, { appUseDays: 10 }), 30).praise.note).toBe('Every plan counts.')
  })

  it('leaves the comparison out without an earlier period', () => {
    const story = analyticsStory(answer(week, { previousCompletionRate: null }), 7)
    expect(story.week.note).toBe('25 of 32 tasks done. That’s 78%.')
    expect(story.praise.rows.map((row) => row.title)).toEqual(['Reading'])
  })

  it.each([
    [70, 'same as 70%'],
    [80, 'down from 80%'],
  ])('compares with %i%% before', (before, words) => {
    const story = analyticsStory(answer(week, { completionRate: 70, previousCompletionRate: before }), 7)
    expect(story.week.note).toContain(words)
  })

  it('uses the singular for one day and one task, with no empty praise', () => {
    const story = analyticsStory(
      answer([dayAt(0, 0, 0)], { appUseDays: 0, done: 0, dropped: 0, completionRate: null, mostDropped: [], alwaysDone: [], categoryTotals: undefined }),
      30,
    )
    expect(story.trust.bars[0].count).toBe('0 of 1 day')
    expect(story.praise.rows).toEqual([])
    expect(story.week.note).toBe('No tasks planned.')
    expect(story.time).toBeNull()
    expect(allText(answer([dayAt(0, 1, 0)], { done: 1, dropped: 0 }), 7)).toContain('1 of 1 task done.')
    expect(allText(answer([dayAt(0, 1, 0)]), 7)).toContain('Your last day on Milos.')
    expect(allText(answer([dayAt(0, 0, 0)]), 30)).not.toMatch(/NaN|Infinity/)
  })
})
