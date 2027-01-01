import { useEffect, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { TASK_DRAFT_DRAG_TYPE, type DropDraft } from '../../board/types/board.ts'
import BoardNotice from '../../board/components/BoardNotice.tsx'
import { affectsTodos, hasDay, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { useTodos } from '../hooks/useTodos.ts'
import type { Todo } from '../types/todo.ts'
import { DEFAULT_BLOCK_MINUTES } from '../utils/scheduleForm.ts'
import { isScheduled, sortTodos } from '../utils/todoViews.ts'
import DoneRow from './DoneRow.tsx'
import TodoList, { type TodoWrites } from './TodoList.tsx'
import TodoQuickAdd from './TodoQuickAdd.tsx'
import styles from './TodoPanel.module.css'

const QUICK_ADD_ID = 'todo-panel-add'

type TodoPanelProps = {
  id: string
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

/** Open to-dos beside the Today board (F030, F037). The page's To-do button opens and closes it. */
function TodoPanel({ id, ...listProps }: TodoPanelProps) {
  return (
    <aside id={id} className={styles.panel} aria-label="To-do">
      <div className={styles.header}>
        <h2 className={styles.heading}>To-do</h2>
        <Link to="/todos" className={`ui-btn ${styles.manage}`}>
          Manage
        </Link>
      </div>
      <TodoPanelList {...listProps} />
    </aside>
  )
}

function TodoPanelList({ userId, date, canDrag, revision, change, onDropDraftChange }: Omit<TodoPanelProps, 'id'>) {
  const today = useToday()
  const { todos, status, retry, refresh, create, update, setDone, schedule, unschedule, remove } = useTodos(userId)
  const categories = useTaskCategories(userId)
  // Finished while the panel is open: they stay, crossed out, so a misclick can be undone.
  const [finished, setFinished] = useState<Todo[]>([])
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

  // Every write may touch the shown plan, so each runs through `change`.
  const writes: TodoWrites = {
    update: (todoId, request) => change(() => update(todoId, request), { notify: false }),
    setDone: (todoId, done) =>
      change(
        async () => {
          await setDone(todoId, done)
          const todo = todos.find((item) => item.id === todoId)
          if (done && todo) setFinished((current) => [...current.filter((item) => item.id !== todoId), todo])
        },
        { notify: false },
      ),
    remove: (todoId) => change(() => remove(todoId), { notify: false }),
    schedule: (todoId, day, startTime) => change(() => schedule(todoId, day, startTime)),
    unschedule: (todoId) => change(() => unschedule(todoId)),
  }

  const handleDragStart = (event: DragEvent, todo: Todo) => {
    event.dataTransfer.setData(TASK_DRAFT_DRAG_TYPE, todo.id)
    event.dataTransfer.effectAllowed = 'move'
    onDropDraftChange({
      durationMinutes: todo.durationMinutes ?? DEFAULT_BLOCK_MINUTES,
      onDrop: (startTime) => void writes.schedule(todo.id, date, startTime).catch(report),
    })
  }

  // Unscheduled first, each group high priority first.
  const sorted = sortTodos(todos, 'priority')
  const open = [...sorted.filter((todo) => !isScheduled(todo, today)), ...sorted.filter((todo) => isScheduled(todo, today))]
  const crossedOut = finished.filter((item) => !todos.some((todo) => todo.id === item.id))

  if (status === 'loading') return <p className={styles.note} role="status">Loading to-dos…</p>
  if (status === 'error') {
    return (
      <div className={styles.note} role="alert">
        Couldn&apos;t load your to-dos.{' '}
        <button type="button" className="ui-btn" onClick={retry}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <>
      <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={create} />
      {open.length === 0 && crossedOut.length === 0 ? <p className={styles.note}>No open to-dos.</p> : null}
      <TodoList
        todos={open}
        writes={writes}
        categories={categories}
        today={today}
        scheduleDate={date}
        quickAddId={QUICK_ADD_ID}
        onMessage={setNotice}
        dragProps={(todo) => ({
          draggable: canDrag,
          onDragStart: (event) => handleDragStart(event, todo),
          onDragEnd: () => onDropDraftChange(null),
        })}
      />
      {crossedOut.length > 0 ? (
        <ul className={styles.finished} aria-label="Just finished">
          {crossedOut.map((todo) => (
            <DoneRow key={todo.id} todo={todo}>
              <button type="button" className={`ui-btn ui-btn-ghost ${styles.undo}`} aria-label={`Undo: ${todo.title}`} onClick={() => void writes.setDone(todo.id, false).catch(report)}>
                Undo
              </button>
            </DoneRow>
          ))}
        </ul>
      ) : null}
      <BoardNotice message={notice} tone="error" onDismiss={() => setNotice(null)} />
    </>
  )
}

export default TodoPanel
