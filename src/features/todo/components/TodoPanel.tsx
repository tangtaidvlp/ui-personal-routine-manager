import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import MenuButton from '../../../components/MenuButton.tsx'
import { FlagIcon, MoreIcon } from '../../../components/icons/index.ts'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { TASK_DRAFT_DRAG_TYPE, type DropDraft } from '../../board/types/board.ts'
import BoardNotice from '../../board/components/BoardNotice.tsx'
import { affectsTodos, hasDay, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { TODO_GONE, useTodos } from '../hooks/useTodos.ts'
import type { Todo, TodoRequest } from '../types/todo.ts'
import { priorityLabel } from '../utils/priority.ts'
import { DEFAULT_BLOCK_MINUTES } from '../utils/scheduleForm.ts'
import { todoEditId } from '../utils/todoElementIds.ts'
import { formatDay, isScheduled, sortTodos } from '../utils/todoViews.ts'
import ScheduleDialog from './ScheduleDialog.tsx'
import TodoEditDialog from './TodoEditDialog.tsx'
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
  const { categories, status: categoriesStatus, reload: reloadCategories } = useTaskCategories(userId)
  // Finished while the panel is open: they stay, crossed out, and can be reopened.
  const [finished, setFinished] = useState<Todo[]>([])
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [editing, setEditing] = useState<Todo | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // The first load already covers the revision the list was opened with.
  const [seenRevision, setSeenRevision] = useState(revision)
  const changedIdRef = useRef<string | null>(null)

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

  // A to-do that moved to the other end of the list, or was deleted, drops the focus: give it back.
  useEffect(() => {
    if (!changedIdRef.current || editing || pendingDelete || document.activeElement !== document.body) return
    const target = document.getElementById(todoEditId(changedIdRef.current)) ?? document.getElementById(QUICK_ADD_ID)
    target?.focus()
  }, [todos, editing, pendingDelete])

  const report = (err: unknown) => setNotice(err instanceof ApiError ? err.message : "Couldn't update the to-do. Please try again.")

  const dropFinished = (todoId: string) => setFinished((current) => current.filter((item) => item.id !== todoId))

  const handleToggle = async (todo: Todo, done: boolean) => {
    changedIdRef.current = todo.id
    if (done) setFinished((current) => [...current.filter((item) => item.id !== todo.id), todo])
    try {
      await change(() => setDone(todo.id, done), { notify: false })
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) dropFinished(todo.id)
      report(err)
    }
  }

  const handleSave = async (todo: Todo, request: TodoRequest) => {
    try {
      await change(() => update(todo.id, request), { notify: false })
      setFinished((current) => current.map((item) => (item.id === todo.id ? { ...item, ...request } : item)))
    } catch (err) {
      // Any other refusal shows in the dialog, which keeps what was typed.
      if (!(err instanceof ApiError) || err.status !== 404) throw err
      dropFinished(todo.id)
      setNotice(TODO_GONE)
    }
    setEditing(null)
  }

  const handleDelete = async (todo: Todo) => {
    changedIdRef.current = todo.id
    setIsDeleting(true)
    try {
      await change(() => remove(todo.id), { notify: false })
      dropFinished(todo.id)
    } catch (err) {
      report(err)
    }
    setIsDeleting(false)
    setPendingDelete(null)
    setEditing(null)
  }

  const handleDragStart = (event: DragEvent, todo: Todo) => {
    event.dataTransfer.setData(TASK_DRAFT_DRAG_TYPE, todo.id)
    event.dataTransfer.effectAllowed = 'move'
    onDropDraftChange({
      durationMinutes: todo.durationMinutes ?? DEFAULT_BLOCK_MINUTES,
      onDrop: (startTime) => void change(() => schedule(todo.id, date, startTime)).catch(report),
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

  const renderBlock = (todo: Todo, isFinished: boolean) => (
    <li
      key={todo.id}
      className={styles.block}
      data-priority={todo.priority ?? undefined}
      data-done={isFinished || undefined}
      draggable={canDrag && !isFinished}
      onDragStart={(event) => handleDragStart(event, todo)}
      onDragEnd={() => onDropDraftChange(null)}
    >
      <button type="button" id={todoEditId(todo.id)} className={styles.edit} onClick={() => setEditing(todo)}>
        <span className={styles.text}>
          <span className={styles.title}>{todo.title}</span>{' '}
          {isFinished ? <span className="visually-hidden">(done)</span> : null}
          {!isFinished && todo.scheduled && isScheduled(todo, today) ? (
            <span className={styles.meta}>
              Scheduled {formatDay(todo.scheduled.date, today)}, {todo.scheduled.startTime}
            </span>
          ) : null}
        </span>
        {!isFinished && todo.priority ? (
          <span className={styles.flag} role="img" aria-label={`${priorityLabel(todo.priority)} priority`} title={`${priorityLabel(todo.priority)} priority`}>
            <FlagIcon size={16} />
          </span>
        ) : null}
      </button>
      <div className={styles.menu}>
        <MenuButton label={`Options: ${todo.title}`} content={<MoreIcon size={18} />} className={styles.more} align="end" panelWidth="fit">
          <button type="button" onClick={() => void handleToggle(todo, !isFinished)}>
            {isFinished ? 'Mark as not done' : 'Mark as done'}
          </button>
          {isFinished ? null : (
            <button type="button" onClick={() => setScheduling(todo)}>
              Schedule
            </button>
          )}
          {!isFinished && isScheduled(todo, today) ? (
            <button type="button" onClick={() => void change(() => unschedule(todo.id)).catch(report)}>
              Unschedule
            </button>
          ) : null}
        </MenuButton>
      </div>
    </li>
  )

  return (
    <>
      <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={create} isCompact />
      {open.length === 0 && crossedOut.length === 0 ? <p className={styles.note}>No open to-dos.</p> : null}
      <ul className={styles.list}>
        {[...open.map((todo) => renderBlock(todo, false)), ...crossedOut.map((todo) => renderBlock(todo, true))]}
      </ul>
      {editing ? (
        <TodoEditDialog
          key={editing.id}
          todo={editing}
          categories={categories}
          hasCategoriesError={categoriesStatus === 'error'}
          onRetryCategories={reloadCategories}
          onSave={(request) => handleSave(editing, request)}
          onDelete={() => setPendingDelete(editing)}
          onClose={() => setEditing(null)}
        />
      ) : null}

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
      <ConfirmDialog
        isOpen={pendingDelete !== null}
        message={pendingDelete?.scheduled ? 'Delete this to-do? Its block stays on the timeline as an ordinary task.' : 'Delete this to-do?'}
        isLoading={isDeleting}
        onConfirm={() => pendingDelete && void handleDelete(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
      <BoardNotice message={notice} tone="error" onDismiss={() => setNotice(null)} />
    </>
  )
}

export default TodoPanel
