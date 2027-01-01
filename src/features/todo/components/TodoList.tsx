import { useEffect, useRef, useState, type HTMLAttributes } from 'react'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import { ApiError } from '../../../lib/api.ts'
import type { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import type { useTodos } from '../hooks/useTodos.ts'
import type { Todo, TodoPriority, TodoRequest } from '../types/todo.ts'
import { todoCheckId, todoEditId } from '../utils/todoElementIds.ts'
import { toTodoRequest } from '../utils/todoRules.ts'
import ScheduleDialog from './ScheduleDialog.tsx'
import type { TodoActionHandlers } from './TodoActions.tsx'
import TodoEditDialog from './TodoEditDialog.tsx'
import styles from './TodoList.module.css'
import TodoOptionsCard from './TodoOptionsCard.tsx'
import TodoRow from './TodoRow.tsx'
import TodoRowMenu from './TodoRowMenu.tsx'

export type TodoWrites = Pick<ReturnType<typeof useTodos>, 'update' | 'setDone' | 'schedule' | 'unschedule' | 'remove'>

type TodoListProps = {
  /** The open to-dos to show, in order. */
  todos: Todo[]
  /** Each throws (ApiError) when the server refuses. */
  writes: TodoWrites
  categories: ReturnType<typeof useTaskCategories>
  /** `yyyy-MM-dd`. */
  today: string
  /** The day "Schedule" starts on. */
  scheduleDate: string
  /** Phones show a row's options as a card. */
  isMobile?: boolean
  /** Gets the focus when no row is left to take it. */
  quickAddId: string
  onFinished?: () => void
  /** What went wrong, or null after a change that worked. */
  onMessage: (message: string | null) => void
  /** A to-do opened from outside the list, and what to do when its dialog closes. */
  linked?: Todo | null
  onLinkedClose?: () => void
  /** Makes the rows draggable. */
  dragProps?: (todo: Todo) => HTMLAttributes<HTMLLIElement>
}

const UPDATE_FAILED = "Couldn't update the to-do. Please try again."

const isGone = (err: unknown) => err instanceof ApiError && err.status === 404

/** Open to-dos with everything one can do to them; the To-do list page and Today's panel both show this. */
function TodoList({ todos, writes, categories, today, scheduleDate, isMobile = false, quickAddId, onFinished, onMessage, linked = null, onLinkedClose, dragProps }: TodoListProps) {
  const [picked, setPicked] = useState<Todo | null>(null)
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [optionsId, setOptionsId] = useState<string | null>(null)
  const focusTargetsRef = useRef<string[] | null>(null)
  const editing = picked ?? linked

  // When the focused control disappears (row ticked away, deleted or re-filtered), move focus nearby.
  useEffect(() => {
    const targets = focusTargetsRef.current
    const isFocusLost = !document.activeElement || document.activeElement === document.body
    if (!targets || !isFocusLost || editing || scheduling || pendingDelete) return
    focusTargetsRef.current = null
    targets.map((id) => document.getElementById(id)).find(Boolean)?.focus()
  })

  const focusNeighbourOf = (todoId: string) => {
    const index = todos.findIndex((todo) => todo.id === todoId)
    const neighbours = [todos[index + 1], todos[index - 1]].filter(Boolean)
    focusTargetsRef.current = [...neighbours.map((todo) => todoCheckId(todo.id)), quickAddId]
  }

  const closeEditing = () => {
    setPicked(null)
    if (linked) onLinkedClose?.()
  }

  /** Runs a change and reports how it went; true when it worked. */
  const attempt = async (action: () => Promise<unknown>, failureMessage = UPDATE_FAILED): Promise<boolean> => {
    try {
      await action()
      onMessage(null)
      return true
    } catch (err) {
      focusTargetsRef.current = null
      onMessage(err instanceof ApiError ? err.message : failureMessage)
      return false
    }
  }

  const handleFinish = async (todo: Todo) => {
    focusNeighbourOf(todo.id)
    if (await attempt(() => writes.setDone(todo.id, true))) onFinished?.()
  }

  const handleSave = async (todo: Todo, request: TodoRequest) => {
    try {
      await writes.update(todo.id, request)
      onMessage(null)
    } catch (err) {
      // Any other refusal shows in the dialog, which keeps what was typed.
      if (!isGone(err)) throw err
      onMessage((err as ApiError).message)
    }
    focusTargetsRef.current = [todoEditId(todo.id), quickAddId]
    closeEditing()
  }

  const handleDelete = async (todo: Todo) => {
    focusNeighbourOf(todo.id)
    setIsDeleting(true)
    await attempt(() => writes.remove(todo.id), "Couldn't delete the to-do. Please try again.")
    setIsDeleting(false)
    setPendingDelete(null)
    // Deleted from its own dialog: that closes too.
    if (editing?.id === todo.id) closeEditing()
  }

  const actions: TodoActionHandlers = {
    onChangePriority: (todo: Todo, priority: TodoPriority | null) => void attempt(() => writes.update(todo.id, { ...toTodoRequest(todo), priority })),
    onSchedule: setScheduling,
    onEdit: setPicked,
    onDelete: setPendingDelete,
  }

  return (
    <>
      {todos.length > 0 ? (
        <ul className={styles.list}>
          {todos.map((todo) => (
            <TodoRow
              key={todo.id}
              todo={todo}
              today={today}
              categoryName={categories.categories.find((category) => category.id === todo.categoryId)?.name}
              onFinish={handleFinish}
              onEdit={setPicked}
              menu={<TodoRowMenu todo={todo} isMobile={isMobile} onOpenCard={(opened) => setOptionsId(opened.id)} {...actions} />}
              dragProps={dragProps?.(todo)}
            />
          ))}
        </ul>
      ) : null}

      {isMobile ? <TodoOptionsCard todo={todos.find((todo) => todo.id === optionsId)} onClose={() => setOptionsId(null)} {...actions} /> : null}

      {editing ? (
        <TodoEditDialog
          key={editing.id}
          todo={editing}
          categories={categories.categories}
          hasCategoriesError={categories.status === 'error'}
          onRetryCategories={categories.reload}
          onSave={(request) => handleSave(editing, request)}
          onDelete={() => setPendingDelete(editing)}
          onClose={() => {
            focusTargetsRef.current = [todoEditId(editing.id), quickAddId]
            closeEditing()
          }}
        />
      ) : null}

      {scheduling ? (
        <ScheduleDialog
          todo={scheduling}
          defaultDate={scheduleDate}
          today={today}
          onSchedule={(date, startTime) => writes.schedule(scheduling.id, date, startTime)}
          onUnschedule={() => writes.unschedule(scheduling.id)}
          onClose={() => {
            focusTargetsRef.current = [todoEditId(scheduling.id), quickAddId]
            setScheduling(null)
          }}
        />
      ) : null}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        message={pendingDelete?.scheduled ? 'Delete this to-do? Its block stays on the timeline as an ordinary task.' : 'Delete this to-do?'}
        isLoading={isDeleting}
        onConfirm={() => pendingDelete && void handleDelete(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}

export default TodoList
