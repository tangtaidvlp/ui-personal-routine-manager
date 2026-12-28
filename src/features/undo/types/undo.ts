/** Label of the undo step a Buddy reply creates. */
export const BUDDY_CHANGES_LABEL = "Buddy's changes"

/** One task as the server returned it. `completed` is set for daily tasks only. Never holds `endTime`. */
export type TaskSnapshot = {
  id: string
  name: string
  description: string | null
  /** HH:mm */
  startTime: string
  durationMinutes: number
  color: string | null
  overlay: boolean
  /** Null = uncategorised (F026). */
  categoryId: string | null
  completed?: boolean
  /** F030: linked to-do. Sent only when a task is re-created, so the server can relink it; never diffed. */
  todoId?: string | null
}

/** Added: `before` is null. Removed: `after` is null. Changed: both, same id. */
export type TaskChange = { before: TaskSnapshot | null; after: TaskSnapshot | null }

/** One user action or Buddy reply on one routine. */
export type UndoStep = { label: string; changes: TaskChange[] }

/** Immutable: replaced on every change so store snapshots stay stable. */
export type RoutineHistory = {
  /** Oldest to newest. */
  undo: UndoStep[]
  /** The next redo is last. */
  redo: UndoStep[]
}

export type TaskInput = Omit<TaskSnapshot, 'id'>

/** Request body of the task-changes endpoints. */
export type TaskChanges = {
  create: TaskInput[]
  update: (TaskInput & { id: string })[]
  delete: string[]
}

export type UndoDirection = 'undo' | 'redo'

export type UndoRedoControls = {
  canUndo: boolean
  canRedo: boolean
  undoLabel: string | null
  redoLabel: string | null
  /** An undo or redo is running. */
  busy: boolean
  /** Another change of this routine is saving. */
  blocked: boolean
  undo: () => Promise<void>
  redo: () => Promise<void>
  notice: string | null
  error: string | null
  dismissNotice: () => void
  dismissError: () => void
}
