import type { ComponentType } from 'react'
import { BarChartIcon, CalendarIcon, ChecklistIcon, LightbulbIcon, RepeatIcon, TargetIcon, type IconProps } from '../icons/index.ts'

/** One sidebar item (specs/.done.F002-ui-refactoring data-model §1). Order is fixed (FR-002). */
export type NavEntry = {
  id: 'today' | 'todos' | 'default-routine' | 'personal-setting' | 'lessons' | 'analytics'
  label: string
  path: string
  icon: ComponentType<IconProps>
  badge?: string
}

export const NAV_ENTRIES: readonly NavEntry[] = [
  { id: 'today', label: 'Today', path: '/today', icon: CalendarIcon },
  { id: 'todos', label: 'To-do', path: '/todos', icon: ChecklistIcon },
  { id: 'default-routine', label: 'Default routine', path: '/default-routine', icon: RepeatIcon },
  { id: 'personal-setting', label: 'Personal Setting', path: '/personal-setting', icon: TargetIcon },
  { id: 'lessons', label: 'Lessons', path: '/lessons', icon: LightbulbIcon },
  { id: 'analytics', label: 'Analytics', path: '/analytics', icon: BarChartIcon },
]
