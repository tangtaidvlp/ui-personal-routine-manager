// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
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
  past: { selectedDate: '2026-03-01', isToday: false, isPast: true, isFuture: false },
  today: { selectedDate: '2026-03-02', isToday: true, isPast: false, isFuture: false },
  future: { selectedDate: '2026-03-03', isToday: false, isPast: false, isFuture: true },
}

function renderPage(day: keyof typeof days, reflectionEnabled: boolean) {
  vi.mocked(useAppConfig).mockReturnValue({ reflectionEnabled })
  vi.mocked(useSelectedDate).mockReturnValue({ ...days[day], setDate: vi.fn(), shift: vi.fn(), goToday: vi.fn() } as never)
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
