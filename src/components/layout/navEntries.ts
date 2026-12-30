import type { ComponentType } from 'react'
import { BarChartIcon, CalendarIcon, ChecklistIcon, LightbulbIcon, RepeatIcon, SlidersIcon, type IconProps } from '../icons/index.ts'

/** One page of the app. Sidebar, tab bar and More share this list; order is fixed. */
export type NavEntry = {
  id: 'today' | 'todos' | 'default-routine' | 'personal-setting' | 'lessons' | 'analytics'
  label: string
  path: string
  icon: ComponentType<IconProps>
  /** On the phone tab bar; the others are under More. */
  isTab?: boolean
}

export const NAV_ENTRIES: readonly NavEntry[] = [
  { id: 'today', label: 'Today', path: '/today', icon: CalendarIcon, isTab: true },
  { id: 'todos', label: 'To-do', path: '/todos', icon: ChecklistIcon, isTab: true },
  { id: 'default-routine', label: 'Default routine', path: '/default-routine', icon: RepeatIcon },
  { id: 'personal-setting', label: 'Personal setting', path: '/personal-setting', icon: SlidersIcon },
  { id: 'lessons', label: 'Lessons', path: '/lessons', icon: LightbulbIcon, isTab: true },
  { id: 'analytics', label: 'Analytics', path: '/analytics', icon: BarChartIcon },
]

/** Pages a phone reaches through More (Profile isn't in the list above). */
export const isUnderMore = (pathname: string) =>
  pathname === '/profile' || NAV_ENTRIES.some((entry) => !entry.isTab && entry.path === pathname)
