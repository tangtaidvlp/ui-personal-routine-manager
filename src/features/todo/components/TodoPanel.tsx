import { useEffect, useId, useState, type DragEvent } from 'react'
import { useDevicePreference } from '../../../hooks/useDevicePreference.ts'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { TASK_DRAFT_DRAG_TYPE, type DropDraft } from '../../board/types/board.ts'
import BoardNotice from '../../board/components/BoardNotice.tsx'
import { affectsTodos, hasDay, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTodos } from '../hooks/useTodos.ts'
import type { Todo } from '../types/todo.ts'
import { DEFAULT_BLOCK_MINUTES } from '../utils/scheduleForm.ts'
import { formatDay, isScheduled, sortTodos } from '../utils/todoViews.ts'
import ScheduleDialog from './ScheduleDialog.tsx'
import TodoQuickAdd from './TodoQuickAdd.tsx'
import styles from './TodoPanel.module.css'

const PANEL_KEY = 'milos.todoPanel'
const PANEL_STATES = ['open', 'closed'] as const
const QUICK_ADD_ID = 'todo-panel-add'

type TodoPanelProps = {
  userId: string
  /** The day the board shows (`yyyy-MM-dd`): where a drop lands. */
  date: string
  /** Timeline view only. */
  canDrag: boolean
  /** Changes each time the board's plan is shown again. */
  revision: number
  /** The plan's change helper: runs the action, reloads the plan and records the undo step. */
  change: <T>(action: () => Promise<T>, options?: { notify?: boolean }) => Promise<T>
  onDropDraftChange: (draft: DropDraft | null) => void
}

/** Open to-dos beside the Today board (F030). Collapsed, it loads nothing. */
function TodoPanel(props: TodoPanelProps) {
  const bodyId = useId()
  const [state, setState] = useDevicePreference(PANEL_KEY, PANEL_STATES, 'closed')
  const isOpen = state === 'open'

  return (
    <aside className={styles.panel} data-open={isOpen || undefined} aria-label="To-do list">
      <button type="button" className="ui-btn" aria-expanded={isOpen} aria-controls={bodyId} onClick={() => setState(isOpen ? 'closed' : 'open')}>
        {isOpen ? 'Hide to-dos' : 'Show to-dos'}
      </button>
      <div id={bodyId} className={styles.body}>
        {isOpen ? <TodoPanelList {...props} /> : null}
      </div>
    </aside>
  )
}

function TodoPanelList({ userId, date, canDrag, revision, change, onDropDraftChange }: TodoPanelProps) {
  const today = useToday()
  const { todos, status, retry, refresh, create, setDone, schedule, unschedule } = useTodos(userId)
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // The first load already covers the revision the list was opened with.
  const [seenRevision, setSeenRevision] = useState(revision)

  useEffect(() => {
    if (revision === seenRevision) return
    setSeenRevision(revision)
    void refresh()
  }, [revision, seenRevision, refresh])

  // A change to the shown day reloads the board, which raises `revision`.
  useBuddyChanges((changes) => {
    if (affectsTodos(changes) && !hasDay(changes, date)) void refresh()
  })

  // A drag can't finish once the list is gone.
  useEffect(() => () => onDropDraftChange(null), [onDropDraftChange])

  const report = (err: unknown) => setNotice(err instanceof ApiError ? err.message : "Couldn't update the to-do. Please try again.")

  const handleTick = async (todo: Todo) => {
    try {
      await change(() => setDone(todo.id, true), { notify: false })
      if (document.activeElement === document.body) document.getElementById(QUICK_ADD_ID)?.focus()
    } catch (err) {
      report(err)
    }
  }

  const handleDragStart = (event: DragEvent, todo: Todo) => {
    event.dataTransfer.setData(TASK_DRAFT_DRAG_TYPE, todo.id)
    event.dataTransfer.effectAllowed = 'move'
    onDropDraftChange({
      durationMinutes: todo.durationMinutes ?? DEFAULT_BLOCK_MINUTES,
      onDrop: (startTime) => void change(() => schedule(todo.id, date, startTime)).catch(report),
    })
  }

  // Unscheduled first, each group by due date.
  const sorted = sortTodos(todos, 'due')
  const ordered = [...sorted.filter((todo) => !isScheduled(todo, today)), ...sorted.filter((todo) => isScheduled(todo, today))]

  if (status === 'loading') return <p className={styles.note} role="status">Loading to-dos…</p>
  if (status === 'error') {
    return (
      <div className={styles.note} role="alert">
        Couldn&apos;t load your to-dos.{' '}
        <button type="button" className="ui-btn ui-btn-ghost" onClick={retry}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <>
      <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={create} />
      {ordered.length === 0 ? <p className={styles.note}>No open to-dos.</p> : null}
      <ul className={styles.list}>
        {ordered.map((todo) => (
          <li
            key={todo.id}
            className={styles.row}
            draggable={canDrag}
            onDragStart={(event) => handleDragStart(event, todo)}
            onDragEnd={() => onDropDraftChange(null)}
          >
            <input type="checkbox" className={styles.check} checked={false} onChange={() => void handleTick(todo)} aria-label={`Done: ${todo.title}`} />
            <div className={styles.text}>
              <p className={styles.title}>{todo.title}</p>
              {todo.scheduled && isScheduled(todo, today) ? (
                <p className={styles.meta}>
                  Scheduled {formatDay(todo.scheduled.date)}, {todo.scheduled.startTime}
                </p>
              ) : null}
            </div>
            <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setScheduling(todo)} aria-label={`Schedule to-do: ${todo.title}`}>
              Schedule
            </button>
          </li>
        ))}
      </ul>

      {scheduling ? (
        <ScheduleDialog
          todo={scheduling}
          defaultDate={date}
          today={today}
          onSchedule={(day, startTime) => change(() => schedule(scheduling.id, day, startTime))}
          onUnschedule={() => change(() => unschedule(scheduling.id))}
          onClose={() => setScheduling(null)}
        />
      ) : null}
      <BoardNotice message={notice} tone="error" onDismiss={() => setNotice(null)} />
    </>
  )
}

export default TodoPanel
