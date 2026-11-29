import { RedoIcon, UndoIcon } from '../../../components/icons/index.ts'
import type { UndoRedoControls } from '../types/undo.ts'
import styles from './UndoRedoButtons.module.css'

type UndoRedoButtonsProps = { controls: UndoRedoControls }

/** Undo and Redo icon buttons for a board toolbar. */
function UndoRedoButtons({ controls }: UndoRedoButtonsProps) {
  const { canUndo, canRedo, undoLabel, redoLabel, busy, blocked, undo, redo } = controls
  const idle = !busy && !blocked
  return (
    <div className={styles.group} role="group" aria-label="Undo and redo">
      <button
        type="button"
        className="ui-icon-btn"
        aria-label="Undo"
        title={undoLabel ? `Undo: ${undoLabel}` : 'Undo'}
        disabled={!canUndo || !idle}
        onClick={() => void undo()}
      >
        <UndoIcon size={16} />
      </button>
      <button
        type="button"
        className="ui-icon-btn"
        aria-label="Redo"
        title={redoLabel ? `Redo: ${redoLabel}` : 'Redo'}
        disabled={!canRedo || !idle}
        onClick={() => void redo()}
      >
        <RedoIcon size={16} />
      </button>
    </div>
  )
}

export default UndoRedoButtons
