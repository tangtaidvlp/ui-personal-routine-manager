import { useCallback, useEffect, useState } from 'react'
import { readSidebarCollapsed, safeLocalStorage, writeSidebarCollapsed } from './sidebarPreference.ts'

/** Same breakpoint App.css uses for the mobile board/chat swap. */
export const MOBILE_QUERY = '(max-width: 760px)'

function matchesMobile(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_QUERY).matches
}

/** Phone or wide layout, and the wide sidebar's stored folded choice. */
export function useSidebar() {
  const [isMobile, setIsMobile] = useState(matchesMobile)
  const [isCollapsed, setIsCollapsed] = useState(() => readSidebarCollapsed(safeLocalStorage()))

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(MOBILE_QUERY)
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggleCollapsed = useCallback(() => {
    setIsCollapsed((current) => {
      const next = !current
      writeSidebarCollapsed(safeLocalStorage(), next)
      return next
    })
  }, [])

  return { isMobile, isCollapsed, toggleCollapsed }
}
