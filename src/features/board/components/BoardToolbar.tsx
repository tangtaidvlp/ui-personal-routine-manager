import { useState, type ReactNode } from 'react'
import { PushDownIcon } from '../../../components/icons/index.ts'
import { MOBILE_QUERY } from '../../../components/layout/useSidebar.ts'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import type { BoardHistory } from '../types/board.ts'
import BoardNotice from './BoardNotice.tsx'
import styles from './BoardToolbar.module.css'
import { HistoryButtons, ZoomControls } from './toolControls.tsx'
import ToolsMenu from './ToolsMenu.tsx'

type BoardToolbarProps = {
  pushMode: boolean
  onTogglePushMode: () => void
  /** Absent = no Reset day (setup boards, F012 FR-009). */
  onResetDay?: () => void
  /** Greys Reset day out (past days). */
  resetDisabled?: boolean
  /** Left end of the row. */
  start?: ReactNode
  /** Beside the tools box. */
  actions?: ReactNode
  history?: BoardHistory
  onAddTask?: () => void
  menuActions?: ReactNode
  /** Default true (F016): false leaves out zoom, which only acts on the timeline (radial view). */
  showZoom?: boolean
  /** Greys the row under a dark layer (F045); the caller makes it inert. */
  isDimmed?: boolean
}

/**
 * The tools row (also shared between the two boards of F007 R11): a page control at the left, one box of tools
 * at the right. Phones keep only Push mode and "More" in the box. When the row is narrow on wide screens, the
 * labels of Timeline/Circle hide first, then Push mode's, then undo/redo and zoom move into "More" (container query).
 */
function BoardToolbar({
  pushMode,
  onTogglePushMode,
  onResetDay,
  resetDisabled = false,
  start = null,
  actions = null,
  history,
  onAddTask,
  menuActions = null,
  showZoom = true,
  isDimmed = false,
}: BoardToolbarProps) {
  const isPhone = useMediaQuery(MOBILE_QUERY)

  // Shown once, when Push mode goes from off to on.
  const [showPushNotice, setShowPushNotice] = useState(false)
  const togglePushMode = () => {
    setShowPushNotice(!pushMode)
    onTogglePushMode()
  }

  return (
    <>
      <div className={styles.toolbar} role="group" aria-label="Timeline controls" data-dimmed={isDimmed || undefined}>
        <div className={styles.row} data-has-start={start ? '' : undefined} data-has-actions={actions ? '' : undefined}>
          {start}
          <div className={styles.end}>
            {actions}
            <div className={styles.box}>
              {!isPhone && history ? (
                <div className={styles.foldable}>
                  <HistoryButtons history={history} />
                  <span className={styles.separator} aria-hidden="true" />
                </div>
              ) : null}
              {!isPhone && showZoom ? (
                <div className={styles.foldable}>
                  <ZoomControls />
                  <span className={styles.separator} aria-hidden="true" />
                </div>
              ) : null}
              <button
                type="button"
                className={styles.push}
                onClick={togglePushMode}
                aria-label="Push mode"
                aria-pressed={pushMode}
                title="When on, moving or resizing a task pushes the other tasks"
              >
                <span className={styles.pushFace}>
                  <PushDownIcon size={18} aria-hidden="true" />
                  <span className={styles.pushLabel}>Push mode</span>
                </span>
              </button>
              <ToolsMenu
                history={history}
                showZoom={showZoom}
                onAddTask={onAddTask}
                pageActions={menuActions}
                onResetDay={onResetDay}
                resetDisabled={resetDisabled}
              />
            </div>
          </div>
        </div>
      </div>
      {/* Outside the toolbar: its container query would trap the fixed notice inside it. */}
      <BoardNotice
        tone="info"
        variant="strong"
        autoHideMs={5000}
        message={showPushNotice ? 'Push mode is on: moving or resizing a task pushes the other tasks.' : null}
        onDismiss={() => setShowPushNotice(false)}
      />
    </>
  )
}

export default BoardToolbar
