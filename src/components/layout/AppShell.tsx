import { recordAppEvent } from '../../features/app-events/api/appEvents.ts'
import { useContext, useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router-dom'
import AuthContext from '../../context/AuthContext.ts'
import { useWalkthrough } from '../../features/walkthrough/hooks/useWalkthrough.ts'
import { useMorningCheckIn } from '../../features/buddy-chat/hooks/useMorningCheckIn.ts'
import { publishBuddyMessage } from '../../features/buddy-chat/utils/buddyMessages.ts'
import BuddyPanel from '../../features/buddy-chat/components/BuddyPanel.tsx'
import IntroSlides from '../../features/walkthrough/components/IntroSlides.tsx'
import Sidebar from './Sidebar.tsx'
import type { ShellOutletContext } from './shellContext.ts'
import { readBuddyOpen, writeBuddyOpen } from './buddyPreference.ts'
import { safeLocalStorage } from './sidebarPreference.ts'
import { useSidebar } from './useSidebar.ts'
import './AppShell.css'

type AppShellProps = {
  onLogout: () => void
}

/** Layout route for every signed-in, onboarded page: sidebar + page outlet (contracts/ui-shell.md). */
function AppShell({ onLogout }: AppShellProps) {
  const { user } = useContext(AuthContext)
  const sidebar = useSidebar()
  const { isMobile, isCollapsed, isMobileOpen, closeMobile, openMobile, toggleCollapsed } = sidebar
  // After onboarding, the instructions only open on request ("Replay tour", FR-009).
  const walkthrough = useWalkthrough()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const overlayOpen = isMobile && isMobileOpen
  // Wide screens open Buddy by default and remember the choice; phones start closed. The state lives here so the
  // panel keeps it across pages.
  const [buddyOpen, setBuddyOpen] = useState(() => !isMobile && readBuddyOpen(safeLocalStorage()))
  const wasMobile = useRef(isMobile)
  useEffect(() => {
    if (wasMobile.current === isMobile) return
    wasMobile.current = isMobile
    setBuddyAuto(false)
    setBuddyOpen(!isMobile && readBuddyOpen(safeLocalStorage()))
  }, [isMobile])
  // True while the panel is open because the morning check-in opened it (F023).
  const [buddyAuto, setBuddyAuto] = useState(false)
  const setBuddyOpenByUser = (open: boolean) => {
    setBuddyAuto(false)
    setBuddyOpen(open)
    if (!isMobile) writeBuddyOpen(safeLocalStorage(), open)
  }
  const userId = user?.id
  useEffect(() => {
    if (!userId) return
    recordAppEvent(userId, 'APP_OPENED')
    const onVisible = () => document.visibilityState === 'visible' && recordAppEvent(userId, 'APP_OPENED')
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [userId])
  useMorningCheckIn(user?.id, (message) => {
    publishBuddyMessage(message)
    setBuddyAuto(true)
    setBuddyOpen(true)
  })
  const wasOverlayOpen = useRef(false)

  // Escape closes the overlay.
  useEffect(() => {
    if (!overlayOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMobile()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [overlayOpen, closeMobile])

  // Closing the overlay returns focus to the burger.
  useEffect(() => {
    if (wasOverlayOpen.current && !overlayOpen) menuButtonRef.current?.focus()
    wasOverlayOpen.current = overlayOpen
  }, [overlayOpen])

  const sidebarState = isMobile ? (isMobileOpen ? 'open' : 'closed') : isCollapsed ? 'collapsed' : 'expanded'

  const outletContext: ShellOutletContext = {
    user,
    onLogout,
    openSidebar: openMobile,
    isMobile,
    isMobileOpen,
    menuButtonRef,
  }

  return (
    <div className="app-shell" data-sidebar={sidebarState} data-buddy={buddyOpen ? 'open' : 'closed'}>
      <Sidebar
        user={user}
        isCollapsed={isCollapsed}
        isMobile={isMobile}
        isMobileOpen={isMobileOpen}
        onToggleCollapsed={toggleCollapsed}
        onCloseMobile={closeMobile}
        onReplayTour={() => {
          closeMobile()
          walkthrough.open('app')
        }}
      />
      {overlayOpen ? <div className="app-shell-backdrop" onClick={closeMobile} aria-hidden="true" /> : null}
      <main className="app-shell-main" inert={overlayOpen || (isMobile && buddyOpen) || undefined}>
        <Outlet context={outletContext} />
      </main>
      {user?.id ? (
        <BuddyPanel
          key={user.id}
          userId={user.id}
          open={buddyOpen}
          onOpenChange={setBuddyOpenByUser}
          auto={buddyAuto}
          isMobile={isMobile}
        />
      ) : null}
      <IntroSlides state={walkthrough.state} dispatch={walkthrough.dispatch} />
    </div>
  )
}

export default AppShell
