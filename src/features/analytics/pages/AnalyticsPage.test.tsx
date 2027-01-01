// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { fetchAnalytics } from '../api/analytics.ts'
import type { Analytics } from '../types/analytics.ts'
import AnalyticsPage from './AnalyticsPage.tsx'

vi.mock('../api/analytics.ts')
vi.mock('../../../components/layout/PageHeader.tsx', () => ({
  default: ({ children, actions }: { children: ReactNode; actions: ReactNode }) => (
    <header>
      {children}
      {actions}
    </header>
  ),
}))
vi.mock('../../../components/layout/shellContext.ts', () => ({ useShellContext: () => ({ user: { id: 'u1' } }) }))
vi.mock('../../buddy-noticed/components/BuddyNoticedSection.tsx', () => ({ default: () => <p>noticed section</p> }))

const settings = vi.hoisted(() => ({ value: { status: 'ready', showBuddyNoticed: true } }))
vi.mock('../../settings/hooks/useUserSettings.ts', () => ({ useUserSettings: () => settings.value }))

const data: Analytics = {
  from: '2026-12-04',
  to: '2026-12-10',
  finishedDays: 7,
  completionRate: 80,
  previousCompletionRate: 74,
  done: 20,
  dropped: 5,
  noPlanDays: 1,
  appUseDays: 6,
  days: [{ date: '2026-12-04', status: 'PLANNED', done: 4, dropped: 1 }],
  mostDropped: [{ name: 'Run 6:00', dropped: 4, planned: 6 }],
  alwaysDone: [{ name: 'Meditate', planned: 6 }],
  bestWeekday: null,
  hardestWeekday: null,
}

beforeEach(() => {
  settings.value = { status: 'ready', showBuddyNoticed: true }
  vi.mocked(fetchAnalytics).mockResolvedValue(data)
})

const renderPage = () => render(<AnalyticsPage />, { wrapper: MemoryRouter })
const sectionNames = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('AnalyticsPage', () => {
  it('shows the sections in order, with the figures of the answer', async () => {
    renderPage()
    expect(await screen.findByRole('region', { name: 'Well done' })).toHaveTextContent('Done 6 of 6 days.')
    expect(sectionNames()).toEqual(['A look at your time with me, buddy', 'Well done 👏', 'Worth noting', 'Your week'])
    expect(screen.getByRole('region', { name: 'A look at your time with me, buddy' })).toHaveTextContent('Opened Milos6 of 7 days')
    expect(screen.getByText('Skipped 4 of 6 days.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Plan today' })).toHaveAttribute('href', '/today')
    expect(screen.getByRole('img', { name: 'Fri 04/12: 4 of 5 done' })).toBeInTheDocument()
  })

  it('says each bar of the time chart and lists the totals', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue({
      ...data,
      days: [{ date: '2026-12-04', status: 'PLANNED', done: 1, dropped: 0, categories: [{ categoryId: null, minutes: 90 }] }],
      categoryTotals: [{ categoryId: null, name: 'No category', color: null, minutes: 90 }],
    })
    renderPage()
    const time = await screen.findByRole('region', { name: 'Where your time went' })
    expect(within(time).getByRole('img', { name: 'Fri 04/12: No category 1h 30m' })).toBeInTheDocument()
    expect(within(time).getByRole('listitem')).toHaveTextContent('No category1h 30m')
  })

  it('unfolds more than three rows', async () => {
    const user = userEvent.setup()
    vi.mocked(fetchAnalytics).mockResolvedValue({ ...data, alwaysDone: ['A', 'B', 'C'].map((name) => ({ name, planned: 6 })) })
    renderPage()
    const praise = await screen.findByRole('region', { name: 'Well done' })
    expect(within(praise).getAllByRole('listitem')).toHaveLength(3)
    await user.click(within(praise).getByRole('button', { name: 'Show 1 more' }))
    expect(within(praise).getAllByRole('listitem')).toHaveLength(4)
    expect(within(praise).getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true')
  })

  it('loads the 30 day range when picked', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('region', { name: 'Your week' })
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(fetchAnalytics).toHaveBeenLastCalledWith('u1', 30)
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
    const month = await screen.findByRole('region', { name: 'Your last 30 days' })
    expect(within(month).getAllByRole('img')).toHaveLength(30)
  })

  it('shows the empty state without figures', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue({ ...data, finishedDays: 0, days: [], completionRate: null })
    renderPage()
    expect(await screen.findByText('No finished days yet. Check back tomorrow.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 2 })).not.toBeInTheDocument()
  })

  it('says so when the answer fails', async () => {
    vi.mocked(fetchAnalytics).mockRejectedValue(new Error('500'))
    renderPage()
    expect(await screen.findByRole('alert')).toHaveTextContent('load your analytics')
  })

  it('shows Buddy noticed only when the setting is on', async () => {
    const { unmount } = renderPage()
    expect(await screen.findByText('noticed section')).toBeInTheDocument()
    unmount()
    settings.value = { status: 'ready', showBuddyNoticed: false }
    renderPage()
    await screen.findByRole('region', { name: 'Your week' })
    expect(screen.queryByText('noticed section')).not.toBeInTheDocument()
  })
})
