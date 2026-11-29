import { useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { previewPositions, type DragChange, type Position } from '../utils/dragPreview.ts'
import { breaksCap, dropUpdates, parseTime, ranOutOfRoom, toTimedTasks } from '../utils/dragSession.ts'
import { OVERLAP_CAP_MESSAGE } from '../utils/overlapCap.ts'
import type { BoardTask } from '../types/board.ts'

const SAVE_FAILED_MESSAGE = "Something went wrong. Your change wasn't saved."
const NO_ROOM_MESSAGE = 'No space left to push. The day ends at 24:00.'

type Options = {
  tasks: BoardTask[]
  /** The page's Push mode; absent = the hook keeps its own. */
  pushMode?: boolean
  onTogglePushMode?: () => void
  onPersistTaskChange?: (tasks: BoardTask[]) => unknown
}

/**
 * The drag session both boards share (F019): the live preview, the drop (3-task cap, one save of the
 * dragged and pushed tasks, locked until it settles) and the messages. The board keeps its own input
 * (pixels or angles to minutes) and calls `move`, `drop` and `cancel`.
 */
export function useTaskDrag({ tasks, pushMode: sharedPushMode, onTogglePushMode, onPersistTaskChange }: Options) {
  const [ownPushMode, setOwnPushMode] = useState(false)
  const pushMode = sharedPushMode ?? ownPushMode
  const [drag, setDrag] = useState<DragChange | null>(null)
  // Where the dropped tasks stay while the save runs.
  const [pending, setPending] = useState<Map<string | undefined, Position> | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const timed = toTimedTasks(tasks)
  const previewFor = (change: DragChange) => previewPositions(timed, change, pushMode)
  const preview = drag ? previewFor(drag) : null
  const blocked = preview !== null && breaksCap(timed, preview)

  const move = (next: DragChange) => {
    setDrag(next)
    // Push mode: say so once a push has no gap left to close.
    if (pushMode && ranOutOfRoom(next, previewFor(next).get(next.taskId))) setNotice(NO_ROOM_MESSAGE)
  }

  const drop = async (finished: DragChange) => {
    setDrag(null)
    const positions = previewFor(finished)
    const dragged = positions.get(finished.taskId)
    const stored = timed.find((task) => task.id === finished.taskId)
    if (!dragged || !stored || (dragged.start === stored.start && dragged.duration === stored.duration)) return
    if (breaksCap(timed, positions)) {
      setNotice(OVERLAP_CAP_MESSAGE)
      return
    }
    if (!onPersistTaskChange) return
    // Show the drop at once and lock the board until the save settles.
    setPending(positions)
    try {
      await onPersistTaskChange(dropUpdates(tasks, positions))
    } catch (error) {
      setNotice(error instanceof ApiError && error.status >= 400 && error.status < 500 ? error.message : SAVE_FAILED_MESSAGE)
    } finally {
      setPending(null)
    }
  }

  // Where a task is drawn: in Normal mode an Overlay-off task follows the pointer while it is moved and the
  // map holds its drop slot (F017 R2); otherwise the live preview, then the pending drop, then the stored slot.
  const positionOf = (task: BoardTask): Position => {
    const stored = { start: parseTime(task.startTime), duration: task.durationMinutes }
    if (!pushMode && drag?.mode === 'move' && drag.taskId === task.id && task.overlay === false) {
      return { start: drag.liveStart, duration: stored.duration }
    }
    return preview?.get(task.id) ?? pending?.get(task.id) ?? stored
  }

  return {
    pushMode,
    togglePushMode: onTogglePushMode ?? (() => setOwnPushMode(!pushMode)),
    drag,
    move,
    drop,
    cancel: () => setDrag(null),
    positionOf,
    blocked,
    pending: pending !== null,
    notice,
    dismissNotice: () => setNotice(null),
  }
}
