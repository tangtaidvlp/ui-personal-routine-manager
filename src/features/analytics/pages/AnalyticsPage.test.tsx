// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAnalytics } from '../api/analytics.ts'
import type { Analytics } from '../types/analytics.ts'
import AnalyticsPage from './AnalyticsPage.tsx'

vi.mock('../api/analytics.ts')
vi.mock('../../../components/layout/PageHeader.tsx', () => ({ default: ({ children }: { children: unknown }) => <header>{children as never}</header> }))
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

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('AnalyticsPage', () => {
  it('shows the figures', async () => {
    render(<AnalyticsPage />)
    expect(await screen.findByText('80%')).toBeInTheDocument()
    expect(screen.getByText('▲ +6% vs previous 7 days')).toBeInTheDocument()
    expect(screen.getByText('20 · 5')).toBeInTheDocument()
    expect(screen.getByText('dropped 4 of 6 days')).toBeInTheDocument()
    expect(screen.getByText('6 of 6 days')).toBeInTheDocument()
    expect(screen.queryByText(/used the app on/)).not.toBeInTheDocument()
  })

  it('loads the 30 day range when toggled', async () => {
    const user = userEvent.setup()
    render(<AnalyticsPage />)
    await screen.findByText('80%')
    await user.click(screen.getByRole('button', { name: '30 days' }))
    expect(fetchAnalytics).toHaveBeenLastCalledWith('u1', 30)
    expect(screen.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows the empty state without figures', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue({ ...data, finishedDays: 0, days: [], completionRate: null })
    render(<AnalyticsPage />)
    expect(await screen.findByText('No finished days yet. Check back tomorrow.')).toBeInTheDocument()
    expect(screen.queryByText('How tasks going')).not.toBeInTheDocument()
  })

  it('shows the low-use note when the app was used on under half the days', async () => {
    vi.mocked(fetchAnalytics).mockResolvedValue({ ...data, appUseDays: 3 })
    render(<AnalyticsPage />)
    expect(await screen.findByText(/You used the app on 3 of 7 days/)).toBeInTheDocument()
  })

  it('shows Buddy noticed only when the setting is on', async () => {
    const { unmount } = render(<AnalyticsPage />)
    expect(await screen.findByText('noticed section')).toBeInTheDocument()
    unmount()
    settings.value = { status: 'ready', showBuddyNoticed: false }
    render(<AnalyticsPage />)
    await screen.findByText('80%')
    expect(screen.queryByText('noticed section')).not.toBeInTheDocument()
  })
})
