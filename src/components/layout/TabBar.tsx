import type { ComponentType, RefObject } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BuddyFace, MenuIcon, type IconProps } from '../icons/index.ts'
import { isUnderMore, NAV_ENTRIES } from './navEntries.ts'
import styles from './TabBar.module.css'

type TabBarProps = {
  isBuddyOpen: boolean
  onOpenBuddy: () => void
  buddyRef: RefObject<HTMLButtonElement | null>
  /** The page behind the open Buddy panel can't be used. */
  isInert: boolean
}

const TABS = NAV_ENTRIES.filter((entry) => entry.isTab)
const ICON_SIZE = 23

/** Phone navigation: Today, To-do, Buddy, Lessons, More. */
function TabBar({ isBuddyOpen, onOpenBuddy, buddyRef, isInert }: TabBarProps) {
  const { pathname } = useLocation()
  // "page" for the page itself; More also stays marked ("true") on the pages opened from it.
  const moreCurrent = pathname === '/more' ? 'page' : isUnderMore(pathname) ? 'true' : undefined

  const tab = (path: string, label: string, TabIcon: ComponentType<IconProps>, current?: 'page' | 'true') => (
    <Link key={path} to={path} className={styles.tab} aria-current={current}>
      <TabIcon size={ICON_SIZE} />
      {label}
    </Link>
  )
  const pageTabs = TABS.map(({ path, label, icon }) => tab(path, label, icon, pathname === path ? 'page' : undefined))

  return (
    <nav aria-label="Main" className={styles.bar} inert={isInert || undefined}>
      {pageTabs.slice(0, 2)}
      <button
        ref={buddyRef}
        type="button"
        className={styles.tab}
        aria-label="Buddy"
        aria-expanded={isBuddyOpen}
        aria-controls="buddy-panel"
        onClick={onOpenBuddy}
      >
        <BuddyFace size={40} />
      </button>
      {pageTabs.slice(2)}
      {tab('/more', 'More', MenuIcon, moreCurrent)}
    </nav>
  )
}

export default TabBar
