// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppConfig } from '../../app-config/hooks/useAppConfig.ts'
import * as dailyApi from '../api/dailyRoutineTasks.ts'
import * as reflectionApi from '../../reflection/api/reflection.ts'
import { useSelectedDate } from '../hooks/useSelectedDate.ts'
import DailyRoutinePage from './DailyRoutinePage.tsx'

vi.mock('../../app-config/hooks/useAppConfig.ts')
vi.mock('../hooks/useSelectedDate.ts')
vi.mock('../api/dailyRoutineTasks.ts')
vi.mock('../../reflection/api/reflection.ts')
vi.mock('../../../components/layout/shellContext.ts', () => ({
  useShellContext: () => ({ user: { id: 'u1' }, openSidebar: () => {}, isMobile: false, isMobileOpen: false, menuButtonRef: { current: null } }),
}))

const days = {
  past: { selectedDate: '2026-03-01', todayValue: '2026-03-02', isToday: false, isPast: true, isFuture: false },
  today: { selectedDate: '2026-03-02', todayValue: '2026-03-02', isToday: true, isPast: false, isFuture: false },
  future: { selectedDate: '2026-03-03', todayValue: '2026-03-02', isToday: false, isPast: false, isFuture: true },
}

function renderPage(day: keyof typeof days, reflectionEnabled: boolean, aheadPlanDays: number | null = 7, selectedDate?: string) {
  vi.mocked(useAppConfig).mockReturnValue({ reflectionEnabled, aheadPlanDays })
  vi.mocked(useSelectedDate).mockReturnValue({ ...days[day], ...(selectedDate && { selectedDate }), setDate: vi.fn(), shift: vi.fn(), goToday: vi.fn() } as never)
  return render(<MemoryRouter><DailyRoutinePage /></MemoryRouter>)
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue({ id: 'r1', date: '2026-03-02', tasks: [] } as never)
  vi.mocked(dailyApi.ensureDailyRoutine).mockResolvedValue({ id: 'r1', date: '2026-03-02', tasks: [] } as never)
})

describe('DailyRoutinePage Reflection switch (F024)', () => {
  it.each(['past', 'today', 'future'] as const)('shows no Reflection switch while off: %s', async (day) => {
    renderPage(day, false)
    expect(await screen.findAllByText(/Add task/i)).not.toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Reflection' })).toBeNull()
    expect(screen.queryByText(/reflect/i)).toBeNull()
    expect(reflectionApi.fetchReflection).not.toHaveBeenCalled()
  })

  it('shows the Reflection switch while on', async () => {
    renderPage('today', true)
    expect((await screen.findAllByRole('button', { name: 'Reflection' })).length).toBeGreaterThan(0)
  })
})

describe('DailyRoutinePage plan ahead (F028)', () => {
  const unplanned = { id: null, date: '2026-03-03', tasks: [] }
  const planned = { id: 'r2', date: '2026-03-03', tasks: [{ id: 't1', name: 'Gym', startTime: '07:00', durationMinutes: 30 }] }

  it('offers to plan an unplanned future day, without Add task', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(unplanned as never)
    renderPage('future', false)
    expect(await screen.findByRole('button', { name: 'Plan this day' })).toBeTruthy()
    expect(screen.queryByText(/Add task/i)).toBeNull()
  })

  it('plans the day on click and shows its tasks', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(unplanned as never)
    vi.mocked(dailyApi.ensureDailyRoutine).mockResolvedValue(planned as never)
    renderPage('future', false)
    fireEvent.click(await screen.findByRole('button', { name: 'Plan this day' }))
    expect(await screen.findAllByText('Gym')).not.toHaveLength(0)
    expect(dailyApi.ensureDailyRoutine).toHaveBeenCalledWith('u1', '2026-03-03')
    expect(screen.queryByRole('button', { name: 'Plan this day' })).toBeNull()
  })

  it('shows an alert when planning fails', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(unplanned as never)
    vi.mocked(dailyApi.ensureDailyRoutine).mockRejectedValue(new Error('boom'))
    renderPage('future', false)
    fireEvent.click(await screen.findByRole('button', { name: 'Plan this day' }))
    const alert = await screen.findByText("Couldn't plan this day. Nothing was changed.")
    expect(alert.getAttribute('role')).toBe('alert')
  })

  it('shows the board for a future day that has a plan', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(planned as never)
    renderPage('future', false)
    expect(await screen.findAllByText(/Add task/i)).not.toHaveLength(0)
    expect(screen.queryByRole('button', { name: 'Plan this day' })).toBeNull()
  })

  it('shows the limit message beyond the limit, without a button', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(unplanned as never)
    renderPage('future', false, 7, '2026-03-10') // today + 8
    expect(await screen.findByText("You've reached the limit of future days planning (7 days ahead).")).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Plan this day' })).toBeNull()
  })

  it('offers planning on the last allowed day', async () => {
    vi.mocked(dailyApi.fetchDailyRoutine).mockResolvedValue(unplanned as never)
    renderPage('future', false, 7, '2026-03-09') // today + 7
    expect(await screen.findByRole('button', { name: 'Plan this day' })).toBeTruthy()
  })
})
