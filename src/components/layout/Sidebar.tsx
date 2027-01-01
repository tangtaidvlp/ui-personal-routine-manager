import { NavLink } from 'react-router-dom'
import type { AuthUser } from '../../context/AuthContext.ts'
import { DefaultAvatar, MilosLogo, PanelLeftIcon } from '../icons/index.ts'
import ThemeControl from '../ThemeControl.tsx'
import { NAV_ENTRIES } from './navEntries.ts'

type SidebarProps = {
  user: AuthUser
  isCollapsed: boolean
  onToggleCollapsed: () => void
}

const SIDEBAR_ID = 'app-sidebar'

/** Wide-screen sidebar; folded, it keeps every entry as an icon with a name tip. */
function Sidebar({ user, isCollapsed, onToggleCollapsed }: SidebarProps) {
  // Display name = username, else email (specs/F006 FR-003).
  const displayName = user?.name || user?.email || 'You'
  const toggleLabel = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'

  return (
    <aside id={SIDEBAR_ID} className={isCollapsed ? 'app-sidebar is-rail' : 'app-sidebar'} aria-label="Sidebar">
      <div className="app-sidebar-top">
        <MilosLogo />
        {isCollapsed ? null : (
          <div className="app-brand">
            <div className="app-brand-name">Milos</div>
            <div className="app-brand-note">Beta version</div>
          </div>
        )}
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
        <NavLink to="/profile" className="app-account" aria-label={`Profile: ${displayName}`}>
          <DefaultAvatar size={34} />
          {isCollapsed ? null : <span className="app-account-name" title={displayName}>{displayName}</span>}
        </NavLink>
      </div>
    </aside>
  )
}

export default Sidebar
