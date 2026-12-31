import type { ReactNode } from 'react'
import type { TaskCategory } from '../../task-category/types/taskCategory.ts'
import type { BoardClock } from '../hooks/useBoardClock.ts'

/** What a board reads from a routine, daily or reflection task. */
export type BoardTask = {
  id?: string
  name: string
  description?: string
  /** HH:mm */
  startTime: string
  /** Server-computed; never send. */
  endTime?: string
  durationMinutes: number
  /** Palette id or #RRGGBB (specs/F005). */
  color?: string | null
  completed?: boolean | null
  /** F017: may overlap other tasks. Read from the server; sent only by the task dialog. */
  overlay?: boolean
  /** F026: null/absent = no category. */
  categoryId?: string | null
  /** F030: the to-do this block was scheduled from. Read from the server. */
  todoId?: string | null
}

type BoardRoutine<T extends BoardTask = BoardTask> = {
  id?: string
  tasks?: T[]
}

/** Undo/Redo as the toolbar shows it. The board never imports `undo`; its controls fit this shape. */
export type BoardHistory = {
  canUndo: boolean
  canRedo: boolean
  undoLabel: string | null
  redoLabel: string | null
  /** A step is being applied. */
  busy: boolean
  /** Another change is saving. */
  blocked: boolean
  undo: () => unknown
  redo: () => unknown
}

/** Where a click on the empty timeline asks for a new task. */
export type TaskDraft = { name: string; startTime: string; durationMinutes: number; color?: string }

/** The drag data type that marks a native drag as a task to drop on the timeline (F030). */
export const TASK_DRAFT_DRAG_TYPE = 'application/x-milos-task-draft'

/** A task being dragged onto the timeline from outside the board. */
export type DropDraft = { durationMinutes: number; onDrop: (startTime: string) => void }

/**
 * The props every board takes: `EditingBoard` (timeline) and `RadialBoard` (24-hour circle) are
 * interchangeable (F016), so pages pass the same props to either. A board that has no use for a
 * prop still declares it and ignores it.
 */
export type BoardProps<T extends BoardTask = BoardTask> = {
  routine?: BoardRoutine<T> | null
  /** F026: the user's categories, for the day overview (and the circle's category names). */
  categories?: TaskCategory[]
  /** Accessible name. `RadialBoard` uses it; `EditingBoard` ignores it and always says "Timeline board". */
  label?: string
  /** Default true. False = setup board: no now-line or current-task highlight. */
  liveClock?: boolean
  /** False hides this board's toolbar (a parent shares one toolbar between boards). */
  showToolbar?: boolean
  /** A shared clock (from `useBoardClock`) replaces the board's own. */
  clock?: BoardClock
  /** Page control at the left end of the toolbar (Today: To-do list; phones: Timeline/Circle). */
  toolbarStart?: ReactNode
  /** Page controls beside the tools box. */
  toolbarActions?: ReactNode
  /** Page items in the toolbar's "More" menu: plain buttons. */
  toolbarMenuActions?: ReactNode
  /** Absent = no Undo/Redo. */
  history?: BoardHistory
  /** "Add a task" in the "More" menu; absent = no such item. */
  onAddTask?: () => void
  onResetDay?: () => void
  resetDisabled?: boolean
  /** Default true. False hides the "Mark as done" checks (Reality board). */
  showCompletion?: boolean
  /** Push mode state owned by the page, so it survives switching Timeline and Circle. Absent = the board keeps its own. */
  pushMode?: boolean
  onTogglePushMode?: () => void
  /** Receives the scrolling element (for scroll sync). Timeline only. */
  scrollContainerRef?: (element: HTMLElement | null) => void
  /** Timeline only. With no tasks, an "Add your first task" card sits at 07:00 (F045). */
  firstTaskCard?: boolean
  /** Timeline only. The tools row is dimmed and out of reach (F045 setup steps on phones). */
  isToolbarDimmed?: boolean
  /** Timeline only. */
  onRequestCreateTask?: (draft: TaskDraft) => void
  onRequestEditTask?: (task: T) => void
  /**
   * Called with the changed tasks after a drag (the dragged task, plus the tasks Push mode moved).
   * The returned promise must settle after `routine` shows the saved data, and reject on failure.
   */
  onPersistTaskChange?: (tasks: BoardTask[]) => unknown
  /** Timeline only. */
  onToggleComplete?: (task: T) => Promise<unknown>
  /** Timeline only. While set, the timeline accepts a drop of this draft (F030). */
  dropDraft?: DropDraft | null
  /** Page panel at the left of the board, under its tools row (Today: To-do). */
  beside?: ReactNode
}
