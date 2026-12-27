import { useEffect, useRef, useState, useTransition } from 'react'
import { useSearchParams } from 'react-router-dom'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { affectsTodos, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { fetchTodo } from '../api/todos.ts'
import ScheduleDialog from '../components/ScheduleDialog.tsx'
import TodoEditDialog from '../components/TodoEditDialog.tsx'
import TodoQuickAdd from '../components/TodoQuickAdd.tsx'
import TodoRow from '../components/TodoRow.tsx'
import TodoToolbar, { type PageView, type TodoFilters } from '../components/TodoToolbar.tsx'
import { useDoneTodos } from '../hooks/useDoneTodos.ts'
import { TODO_GONE, useTodos } from '../hooks/useTodos.ts'
import type { Todo, TodoRequest } from '../types/todo.ts'
import { todoCheckId, todoEditId, todoScheduleId } from '../utils/todoElementIds.ts'
import { todoLimitMessage } from '../utils/todoRules.ts'
import { filterByCategory, OPEN_VIEWS, searchTodos, sortTodos, todosInView, type TodoView } from '../utils/todoViews.ts'
import styles from './TodoPage.module.css'

const QUICK_ADD_ID = 'todo-quick-add'

const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

/** To-do list (specs/F030-todo-list). `?open=<id>` opens that to-do's dialog. */
function TodoPage() {
  const { user } = useShellContext()
  const userId = user?.id
  const today = useToday()
  const { todos, limit, status, retry, refresh, create, update, setDone, schedule, unschedule, remove } = useTodos(userId)
  const { categories, status: categoriesStatus, reload: reloadCategories } = useTaskCategories(userId)
  const [view, setView] = useState<PageView>('ALL')
  const done = useDoneTodos(userId, view === 'DONE')
  const [filters, setFilters] = useState<TodoFilters>({ query: '', categoryId: '', sort: 'due' })
  const [editing, setEditing] = useState<Todo | null>(null)
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [isDeleting, startDeleting] = useTransition()
  const [searchParams, setSearchParams] = useSearchParams()
  const openId = searchParams.get('open')
  const focusTargetsRef = useRef<string[] | null>(null)

  const visible =
    view === 'DONE' ? done.todos : sortTodos(filterByCategory(searchTodos(todosInView(todos, view, today), filters.query), filters.categoryId), filters.sort)
  const counts = Object.fromEntries(OPEN_VIEWS.map(({ id }) => [id, todosInView(todos, id, today).length])) as Record<TodoView, number>

  useBuddyChanges((changes) => {
    if (!affectsTodos(changes)) return
    void refresh()
    done.reload()
  })

  // When the focused control disappears (row ticked away, deleted or re-filtered), move focus nearby.
  useEffect(() => {
    const targets = focusTargetsRef.current
    const isFocusLost = !document.activeElement || document.activeElement === document.body
    if (!targets || !isFocusLost || editing || scheduling || pendingDelete) return
    focusTargetsRef.current = null
    targets.map((id) => document.getElementById(id)).find(Boolean)?.focus()
  })

  const focusNeighbourOf = (todoId: string) => {
    const index = visible.findIndex((todo) => todo.id === todoId)
    const neighbours = [visible[index + 1], visible[index - 1]].filter(Boolean)
    focusTargetsRef.current = [...neighbours.map((todo) => todoCheckId(todo.id)), QUICK_ADD_ID]
  }

  const clearOpenParam = () => {
    setSearchParams(
      (params) => {
        params.delete('open')
        return params
      },
      { replace: true },
    )
  }

  // Fetched by id: the to-do may be done, so not in the open list.
  useEffect(() => {
    if (!userId || !openId) return
    let isActive = true
    fetchTodo(userId, openId)
      .then((todo) => isActive && setEditing(todo))
      .catch((err) => {
        if (!isActive) return
        setPageError(err instanceof ApiError && err.status === 404 ? TODO_GONE : errorMessage(err, "Couldn't open the to-do. Please try again."))
        clearOpenParam()
      })
    return () => {
      isActive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the link changes, not on every new setter
  }, [userId, openId])

  const closeDialog = () => {
    if (editing) focusTargetsRef.current = [todoEditId(editing.id), QUICK_ADD_ID]
    setEditing(null)
    if (openId) clearOpenParam()
  }

  const closeSchedule = () => {
    if (scheduling) focusTargetsRef.current = [todoScheduleId(scheduling.id), QUICK_ADD_ID]
    setScheduling(null)
  }

  const handleWriteError = (err: unknown, fallback: string) => {
    focusTargetsRef.current = null
    setPageError(errorMessage(err, fallback))
    if (err instanceof ApiError && err.status === 404) done.reload()
  }

  const handleAdd = async (request: TodoRequest) => {
    await create(request)
    setPageError(null)
  }

  const handleSave = async (todo: Todo, request: TodoRequest) => {
    try {
      await update(todo.id, request)
      setPageError(null)
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 404) throw err
      handleWriteError(err, TODO_GONE)
    }
    done.reload()
    closeDialog()
  }

  const handleToggleDone = async (todo: Todo) => {
    focusNeighbourOf(todo.id)
    try {
      await setDone(todo.id, !todo.done)
      setPageError(null)
      done.reload()
    } catch (err) {
      handleWriteError(err, "Couldn't update the to-do. Please try again.")
    }
  }

  const handleConfirmDelete = () => {
    const todo = pendingDelete
    if (!todo) return
    focusNeighbourOf(todo.id)
    startDeleting(async () => {
      try {
        await remove(todo.id)
        setPageError(null)
        done.reload()
      } catch (err) {
        handleWriteError(err, "Couldn't delete the to-do. Please try again.")
      }
      setPendingDelete(null)
    })
  }

  const emptyText = view === 'ALL' && todos.length === 0 ? "You haven't added any to-dos yet." : 'No to-dos here.'
  const isDoneView = view === 'DONE'

  return (
    <>
      <PageHeader>
        <h1>To-do</h1>
      </PageHeader>
      <div className={styles.page}>
        {pageError ? (
          <p className={styles.error} role="alert">
            {pageError}
          </p>
        ) : null}

        {status === 'loading' ? (
          <p className={styles.note} role="status">
            Loading to-dos…
          </p>
        ) : null}

        {status === 'error' ? (
          <div className={styles.loadError} role="alert">
            <span>Couldn&apos;t load your to-dos.</span>
            <button type="button" className="ui-btn ui-btn-ghost" onClick={retry}>
              Retry
            </button>
          </div>
        ) : null}

        {status === 'ready' ? (
          <section className={`ui-card ${styles.card}`} aria-label="Your to-dos">
            <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={handleAdd} />
            {todos.length >= limit ? <p className={styles.note}>{todoLimitMessage(limit)}</p> : null}

            <TodoToolbar view={view} counts={counts} filters={filters} categories={categories} onViewChange={setView} onFiltersChange={setFilters} />

            {isDoneView && done.hasFailed ? (
              <div className={styles.loadError} role="alert">
                <span>Couldn&apos;t load your done to-dos.</span>
                <button type="button" className="ui-btn ui-btn-ghost" onClick={done.reload}>
                  Retry
                </button>
              </div>
            ) : null}

            {isDoneView && done.isLoading ? (
              <p className={styles.note} role="status">
                Loading done to-dos…
              </p>
            ) : null}

            {visible.length === 0 && !(isDoneView && (done.isLoading || done.hasFailed)) ? <p className={styles.note}>{emptyText}</p> : null}

            {visible.length > 0 ? (
              <ul className={styles.list}>
                {visible.map((todo) => (
                  <TodoRow
                    key={todo.id}
                    todo={todo}
                    today={today}
                    categoryName={categories.find((category) => category.id === todo.categoryId)?.name}
                    onToggleDone={handleToggleDone}
                    onEdit={setEditing}
                    onDelete={setPendingDelete}
                    onSchedule={setScheduling}
                  />
                ))}
              </ul>
            ) : null}

            {isDoneView && done.hasMore ? (
              <button type="button" className="ui-btn" onClick={done.showMore} disabled={done.isLoading}>
                Show more
              </button>
            ) : null}
          </section>
        ) : null}
      </div>

      {editing ? (
        <TodoEditDialog
          key={editing.id}
          todo={editing}
          categories={categories}
          hasCategoriesError={categoriesStatus === 'error'}
          onRetryCategories={reloadCategories}
          onSave={(request) => handleSave(editing, request)}
          onClose={closeDialog}
        />
      ) : null}

      {scheduling ? (
        <ScheduleDialog
          todo={scheduling}
          defaultDate={today}
          today={today}
          onSchedule={(date, startTime) => schedule(scheduling.id, date, startTime)}
          onUnschedule={() => unschedule(scheduling.id)}
          onClose={closeSchedule}
        />
      ) : null}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        message={
          pendingDelete?.scheduled
            ? 'Delete this to-do? Its block stays on the timeline as an ordinary task.'
            : 'Delete this to-do?'
        }
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}

export default TodoPage
