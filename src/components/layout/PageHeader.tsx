import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { BuddyFace, ChevronLeftIcon } from '../icons/index.ts'
import { isBuddyAsleep } from '../../features/buddy-chat/utils/isBuddyAsleep.ts'
import { isUnderMore } from './navEntries.ts'
import { useShellContext } from './shellContext.ts'

type PageHeaderProps = {
  /** Page title area (left). */
  children?: ReactNode
  /** Page actions (right). */
  actions?: ReactNode
}

/**
 * Header row shared by the shell pages. Phones: a back arrow on pages opened from More. Wide screens: Buddy's face
 * while the panel is hidden. Sign out lives on the Profile page (F010).
 */
function PageHeader({ children, actions }: PageHeaderProps) {
  const { isMobile, isBuddyOpen, openBuddy, buddyLauncherRef } = useShellContext()
  const { pathname } = useLocation()
  const hasBack = isMobile && isUnderMore(pathname)
  const hasBuddyFace = !isMobile && !isBuddyOpen

  return (
    <header className="page-header">
      <div className="page-header-start">
        {hasBack ? (
          <Link to="/more" className="page-header-back" aria-label="Back to More">
            <ChevronLeftIcon size={22} />
          </Link>
        ) : null}
        <div className="page-header-title">{children}</div>
      </div>
      {actions || hasBuddyFace ? (
        <div className="page-header-actions">
          {actions}
          {hasBuddyFace ? (
            <button
              ref={buddyLauncherRef}
              type="button"
              className="page-header-buddy"
              aria-label="Need my help? Open Buddy"
              title="Open Buddy"
              aria-expanded={false}
              aria-controls="buddy-panel"
              onClick={openBuddy}
            >
              <span>Need my help?</span>
              <span className="page-header-buddy-face">
                <BuddyFace size={28} isAsleep={isBuddyAsleep()} />
              </span>
            </button>
          ) : null}
        </div>
      ) : null}
    </header>
  )
}

export default PageHeader
