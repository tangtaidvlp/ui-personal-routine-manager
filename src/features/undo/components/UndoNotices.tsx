import BoardNotice from '../../board/components/BoardNotice.tsx'
import type { UndoRedoControls } from '../types/undo.ts'

type UndoNoticesProps = { controls: Pick<UndoRedoControls, 'notice' | 'error' | 'dismissNotice' | 'dismissError'> }

/** The "Undone: …" hint and the failure message. Render outside the board toolbar, which traps fixed children. */
function UndoNotices({ controls }: UndoNoticesProps) {
  return (
    <>
      <BoardNotice message={controls.notice} tone="info" onDismiss={controls.dismissNotice} />
      <BoardNotice message={controls.error} tone="error" onDismiss={controls.dismissError} />
    </>
  )
}

export default UndoNotices
