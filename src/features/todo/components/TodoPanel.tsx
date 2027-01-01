import { useEffect, useRef, useState, type DragEvent } from 'react'
import { Link } from 'react-router-dom'
import MenuButton from '../../../components/MenuButton.tsx'
import { FlagIcon, MoreIcon } from '../../../components/icons/index.ts'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { TASK_DRAFT_DRAG_TYPE, type DropDraft } from '../../board/types/board.ts'
import BoardNotice from '../../board/components/BoardNotice.tsx'
import { affectsTodos, hasDay, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTodos } from '../hooks/useTodos.ts'
import type { Todo } from '../types/todo.ts'
import { priorityLabel } from '../utils/priority.ts'
import { DEFAULT_BLOCK_MINUTES } from '../utils/scheduleForm.ts'
import { todoCheckId } from '../utils/todoElementIds.ts'
import { formatDay, isScheduled, sortTodos } from '../utils/todoViews.ts'
import ScheduleDialog from './ScheduleDialog.tsx'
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
  const { todos, status, retry, refresh, create, setDone, schedule, unschedule } = useTodos(userId)
  // Finished while the panel is open: they stay, crossed out, so a misclick can be undone.
  const [finished, setFinished] = useState<Todo[]>([])
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  // The first load already covers the revision the list was opened with.
  const [seenRevision, setSeenRevision] = useState(revision)
  const toggledIdRef = useRef<string | null>(null)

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

  // A clicked to-do moves to the other end of the list, which drops the focus: give it back.
  useEffect(() => {
    if (!toggledIdRef.current || document.activeElement !== document.body) return
    document.getElementById(todoCheckId(toggledIdRef.current))?.focus()
  }, [todos])

  const report = (err: unknown) => setNotice(err instanceof ApiError ? err.message : "Couldn't update the to-do. Please try again.")

  const handleToggle = async (todo: Todo, done: boolean) => {
    toggledIdRef.current = todo.id
    if (done) setFinished((current) => [...current.filter((item) => item.id !== todo.id), todo])
    try {
      await change(() => setDone(todo.id, done), { notify: false })
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setFinished((current) => current.filter((item) => item.id !== todo.id))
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
      <button type="button" id={todoCheckId(todo.id)} className={styles.toggle} aria-pressed={isFinished} onClick={() => void handleToggle(todo, !isFinished)}>
        <span className={styles.text}>
          <span className={styles.title}>{todo.title}</span>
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
      {isFinished ? null : (
        <div className={styles.menu}>
          <MenuButton label={`Options: ${todo.title}`} content={<MoreIcon size={18} />} className={styles.more} align="end" panelWidth="fit">
            <button type="button" onClick={() => setScheduling(todo)}>
              Schedule
            </button>
            {isScheduled(todo, today) ? (
              <button type="button" onClick={() => void change(() => unschedule(todo.id)).catch(report)}>
                Unschedule
              </button>
            ) : null}
          </MenuButton>
        </div>
      )}
    </li>
  )

  return (
    <>
      {open.length === 0 && crossedOut.length === 0 ? <p className={styles.note}>No open to-dos.</p> : null}
      <ul className={styles.list}>
        {[...open.map((todo) => renderBlock(todo, false)), ...crossedOut.map((todo) => renderBlock(todo, true))]}
      </ul>
      <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={create} isCompact />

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
