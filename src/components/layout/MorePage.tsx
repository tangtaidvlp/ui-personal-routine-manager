import { Link, Navigate } from 'react-router-dom'
import { routineTypeForDate, routineTypeLabel } from '../../utils/routineTypeForDate.ts'
import { ChevronRightIcon, DefaultAvatar } from '../icons/index.ts'
import ThemeControl from '../ThemeControl.tsx'
import { NAV_ENTRIES } from './navEntries.ts'
import PageHeader from './PageHeader.tsx'
import { useShellContext } from './shellContext.ts'
import styles from './MorePage.module.css'

/** Phone "More" tab: the account and everything that isn't on the tab bar. */
function MorePage() {
  const { user, isMobile, onReplayTour } = useShellContext()
  // Wide screens have all of this in the sidebar.
  if (!isMobile) return <Navigate to="/today" replace />

  return (
    <>
      <PageHeader>
        <h1>More</h1>
      </PageHeader>
      <div className={styles.page}>
        <Link to="/profile" className={styles.account}>
          <DefaultAvatar size={48} />
          <span className={styles.accountText}>
            <span className={styles.name}>{user?.name || user?.email || 'You'}</span>
            <span className={styles.routine}>{routineTypeLabel(routineTypeForDate(new Date()))}</span>
          </span>
        </Link>

        <nav aria-label="More pages" className={styles.group}>
          {NAV_ENTRIES.filter((entry) => !entry.isTab).map(({ id, label, path, icon: NavIcon }) => (
            <Link key={id} to={path} className={styles.row}>
              <NavIcon className={styles.rowIcon} />
              <span className={styles.rowLabel}>{label}</span>
              <ChevronRightIcon size={18} className={styles.chevron} />
            </Link>
          ))}
        </nav>

        <div className={styles.group}>
          <div className={styles.row}>
            <span className={styles.rowLabel}>Theme</span>
            <div className={styles.theme}>
              <ThemeControl variant="sidebar" />
            </div>
          </div>
          <button type="button" className={styles.row} onClick={onReplayTour}>
            Replay tour
          </button>
        </div>
      </div>
    </>
  )
}

export default MorePage
