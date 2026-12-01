import { useState, type ReactNode } from 'react'
import styles from './BoardToolbar.module.css'
import { MinusIcon, PlusIcon, PushDownIcon, ResetIcon } from '../../../components/icons/index.ts'
import { useBoardZoom } from '../../settings/hooks/useUserSettings.ts'
import ToolbarMoreMenu from './ToolbarMoreMenu.tsx'
import BoardNotice from './BoardNotice.tsx'
import type { BoardClock } from '../hooks/useBoardClock.ts'

const formatClock = (minutes: number) => {
  const normalized = ((minutes % 1440) + 1440) % 1440
  const h = Math.floor(normalized / 60).toString().padStart(2, '0')
  const m = Math.floor(normalized % 60).toString().padStart(2, '0')
  return `${h}:${m}`
}

type BoardToolbarProps = {
  /** null/undefined = no live clock (setup board): no readout. */
  clock?: BoardClock | null
  pushMode: boolean
  onTogglePushMode: () => void
  /** Absent = no Reset day button (setup boards, F012 FR-009). */
  onResetDay?: () => void
  /** Greys Reset day out (past days). */
  resetDisabled?: boolean
  /** Always visible, at the left end after the clock. */
  start?: ReactNode
  /** Always visible, at the right end. */
  actions?: ReactNode
  menuActions?: ReactNode
  /** Default true (F016): false leaves out zoom, which only acts on the timeline (radial view). */
  showZoom?: boolean
}

/**
 * The timeline toolbar (extracted from EditingBoard for F007 R11), so one toolbar can drive two
 * boards side by side. The clock is always live: no pause or time slider (F010).
 *
 * Secondary tools (zoom on the timeline, Push mode, Reset day, `menuActions`) show inline when the toolbar is wide
 * and fold into a "More" menu when it is narrow (F010 US3, container query in App.css). They are
 * rendered in both places; CSS shows exactly one. `actions` always stay visible.
 */
function BoardToolbar({
  clock = null,
  pushMode,
  onTogglePushMode,
  onResetDay,
  resetDisabled = false,
  start = null,
  actions = null,
  menuActions = null,
  showZoom = true,
}: BoardToolbarProps) {
  // One zoom level shared by every board and saved to the account (specs/F006 FR-010, FR-011).
  const { zoom: zoomLevel, zoomIn, zoomOut, canZoomIn, canZoomOut } = useBoardZoom()

  // Shown once, when Push mode goes from off to on.
  const [showPushNotice, setShowPushNotice] = useState(false)
  const togglePushMode = () => {
    setShowPushNotice(!pushMode)
    onTogglePushMode()
  }

  // Zoom and `menuActions`: inline when wide, in "More" when narrow.
  const secondaryTools = (inMenu: boolean) => (
    <>
      {showZoom && (
        <div className="ob-board-zoom" data-keep-open={inMenu ? '' : undefined}>
          <button
            type="button"
            className="ui-icon-btn"
            onClick={zoomOut}
            disabled={!canZoomOut}
            aria-label="Zoom out"
            title="Zoom out"
          >
            <MinusIcon size={16} />
          </button>
          <span className="ob-board-zoom-label">{Math.round(zoomLevel * 100)}%</span>
          <button
            type="button"
            className="ui-icon-btn"
            onClick={zoomIn}
            disabled={!canZoomIn}
            aria-label="Zoom in"
            title="Zoom in"
          >
            <PlusIcon size={16} />
          </button>
        </div>
      )}
      {menuActions}
    </>
  )

  // Wide: icon + text. Narrow: icon only, always visible next to the other toolbar buttons (never in "More").
  const pushButton = (compact: boolean) => (
    <button
      type="button"
      className={[
        'ui-btn',
        compact ? 'ui-icon-btn' : 'ui-btn-ghost',
        pushMode ? styles.pushOn : '',
      ].filter(Boolean).join(' ')}
      onClick={togglePushMode}
      aria-pressed={pushMode}
      aria-label={compact ? 'Push mode' : undefined}
      title="When on, moving or resizing a task pushes the other tasks"
    >
      <PushDownIcon size={16} aria-hidden="true" />
      {compact ? null : pushMode ? '✓ Push mode' : 'Push mode'}
    </button>
  )
  const resetButton = (compact: boolean) =>
    onResetDay ? (
      <button
        type="button"
        className={compact ? `ui-icon-btn ${styles.resetIcon}` : 'ui-btn ui-btn-danger-text'}
        onClick={onResetDay}
        disabled={resetDisabled}
        aria-label={compact ? 'Reset day' : undefined}
        title={compact ? 'Reset day' : undefined}
      >
        <ResetIcon size={16} aria-hidden="true" />
        {compact ? null : 'Reset day'}
      </button>
    ) : null
  const hasMenu = showZoom || menuActions !== null

  return (
    <>
    <div className="ob-board-toolbar">
      {clock && (
        <div className={styles.time}>
          <strong>{formatClock(clock.currentTime)}</strong>
          <span className="ui-pill ui-pill-success">Live</span>
        </div>
      )}
      {start}
      <div className={styles.controls}>
        <div className="ob-board-tools-inline">
          {secondaryTools(false)}
          {pushButton(false)}
          {resetButton(false)}
        </div>
        <div className="ob-board-tools-compact">
          {pushButton(true)}
          {resetButton(true)}
        </div>
        {hasMenu ? <ToolbarMoreMenu>{secondaryTools(true)}</ToolbarMoreMenu> : null}
        {actions ? (
          <>
            <span className={styles.divider} aria-hidden="true" />
            {actions}
          </>
        ) : null}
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
