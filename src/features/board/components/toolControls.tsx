import { MinusIcon, PlusIcon, RedoIcon, UndoIcon } from '../../../components/icons/index.ts'
import { useBoardZoom } from '../../settings/hooks/useUserSettings.ts'
import type { BoardHistory } from '../types/board.ts'
import styles from './BoardToolbar.module.css'

const isIdle = (history: BoardHistory) => !history.busy && !history.blocked

/** Undo and Redo as buttons: icons in the tools box; with names (and `className`) as menu items. */
export function HistoryButtons({ history, withText = false, className }: { history: BoardHistory; withText?: boolean; className?: string }) {
  const { canUndo, canRedo, undoLabel, redoLabel, undo, redo } = history
  const items = [
    { name: 'Undo', Icon: UndoIcon, can: canUndo, detail: undoLabel, run: undo },
    { name: 'Redo', Icon: RedoIcon, can: canRedo, detail: redoLabel, run: redo },
  ]
  return items.map(({ name, Icon, can, detail, run }) => (
    <button
      key={name}
      type="button"
      className={withText ? className : styles.tool}
      aria-label={name}
      title={detail ? `${name}: ${detail}` : name}
      disabled={!can || !isIdle(history)}
      onClick={() => void run()}
    >
      <Icon size={withText ? 20 : 18} />
      {withText ? name : null}
    </button>
  ))
}

/** One zoom level shared by every board and saved to the account (specs/F006 FR-010, FR-011). */
export function ZoomControls() {
  const { zoom, zoomIn, zoomOut, canZoomIn, canZoomOut } = useBoardZoom()
  return (
    <>
      <button type="button" className={styles.tool} onClick={zoomOut} disabled={!canZoomOut} aria-label="Zoom out" title="Zoom out">
        <MinusIcon size={18} />
      </button>
      <span className={styles.zoomValue}>{Math.round(zoom * 100)}%</span>
      <button type="button" className={styles.tool} onClick={zoomIn} disabled={!canZoomIn} aria-label="Zoom in" title="Zoom in">
        <PlusIcon size={18} />
      </button>
    </>
  )
}
