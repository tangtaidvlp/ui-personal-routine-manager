import type { RefObject } from 'react'
import { useOutletContext } from 'react-router-dom'
import type { AuthUser } from '../../context/AuthContext.ts'

/** What AppShell hands to each page through the router outlet (contracts/ui-shell.md). */
export type ShellOutletContext = {
  user: AuthUser
  onLogout: () => void
  onReplayTour: () => void
  isMobile: boolean
  isBuddyOpen: boolean
  openBuddy: () => void
  /** Whichever control opens Buddy right now; focus returns to it when Buddy closes. */
  buddyLauncherRef: RefObject<HTMLButtonElement | null>
}

export function useShellContext(): ShellOutletContext {
  return useOutletContext<ShellOutletContext>()
}
