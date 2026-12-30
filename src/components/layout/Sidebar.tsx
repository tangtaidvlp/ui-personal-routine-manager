import { Link, NavLink, useLocation } from 'react-router-dom'
import type { AuthUser } from '../../context/AuthContext.ts'
import { ChevronsUpDownIcon, DefaultAvatar, MilosLogo, PanelLeftIcon, PlayCircleIcon, UserIcon } from '../icons/index.ts'
import MenuButton from '../MenuButton.tsx'
import ThemeControl from '../ThemeControl.tsx'
import { NAV_ENTRIES } from './navEntries.ts'

type SidebarProps = {
  user: AuthUser
  isCollapsed: boolean
  onToggleCollapsed: () => void
  onReplayTour: () => void
}

const SIDEBAR_ID = 'app-sidebar'

/** Wide-screen sidebar; folded, it keeps every entry as an icon with a name tip. */
function Sidebar({ user, isCollapsed, onToggleCollapsed, onReplayTour }: SidebarProps) {
  const { pathname } = useLocation()
  // Display name = username, else email (specs/F006 FR-003).
  const displayName = user?.name || user?.email || 'You'
  const toggleLabel = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <aside id={SIDEBAR_ID} className={isCollapsed ? 'app-sidebar is-rail' : 'app-sidebar'} aria-label="Sidebar">
      <div className="app-sidebar-top">
        <MilosLogo />
        {isCollapsed ? null : <span className="app-brand-name">Milos</span>}
        <button
          type="button"
          className="app-sidebar-toggle"
          onClick={onToggleCollapsed}
          aria-label={toggleLabel}
          aria-expanded={!isCollapsed}
          aria-controls={SIDEBAR_ID}
        >
          <PanelLeftIcon />
          {isCollapsed ? <span className="ui-tip" aria-hidden="true">{toggleLabel}</span> : null}
        </button>
      </div>

      <nav aria-label="Main" className="app-nav">
        {NAV_ENTRIES.map(({ id, label, path, icon: NavIcon }) => (
          <NavLink key={id} to={path} className="app-nav-link" aria-label={label}>
            <NavIcon />
            {isCollapsed ? (
              <span className="ui-tip" aria-hidden="true">{label}</span>
            ) : (
              <span className="app-nav-label">{label}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="app-sidebar-bottom">
        <ThemeControl variant="sidebar" isVertical={isCollapsed} />
        <MenuButton
          label={`Account: ${displayName}`}
          className="app-account"
          placement="up"
          isCurrent={pathname === '/profile'}
          content={
            <>
              <DefaultAvatar size={34} />
              {isCollapsed ? null : (
                <>
                  <span className="app-account-name" title={displayName}>{displayName}</span>
                  <ChevronsUpDownIcon size={18} />
                </>
              )}
            </>
          }
        >
          <Link to="/profile" aria-current={pathname === '/profile' ? 'page' : undefined}>
            <UserIcon />
            Profile
          </Link>
          <button type="button" onClick={onReplayTour}>
            <PlayCircleIcon />
            Replay tour
          </button>
        </MenuButton>
      </div>
    </aside>
  )
}

export default Sidebar
