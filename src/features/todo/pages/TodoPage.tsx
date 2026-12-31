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
import DoneTodos from '../components/DoneTodos.tsx'
import ScheduleDialog from '../components/ScheduleDialog.tsx'
import type { TodoActionHandlers } from '../components/TodoActions.tsx'
import TodoEditDialog from '../components/TodoEditDialog.tsx'
import TodoOptionsCard from '../components/TodoOptionsCard.tsx'
import TodoQuickAdd from '../components/TodoQuickAdd.tsx'
import TodoRow from '../components/TodoRow.tsx'
import TodoRowMenu from '../components/TodoRowMenu.tsx'
import TodoToolbar from '../components/TodoToolbar.tsx'
import { useDoneTodos } from '../hooks/useDoneTodos.ts'
import { TODO_GONE, useTodos } from '../hooks/useTodos.ts'
import type { Todo, TodoPriority, TodoRequest } from '../types/todo.ts'
import { todoCheckId, todoEditId } from '../utils/todoElementIds.ts'
import { todoLimitMessage, toTodoRequest } from '../utils/todoRules.ts'
import { applyFilters, countActiveFilters, DEFAULT_FILTERS, OPEN_VIEWS, todosInView, type TodoView } from '../utils/todoViews.ts'
import styles from './TodoPage.module.css'

const QUICK_ADD_ID = 'todo-quick-add'
const FILTER_ID = 'todo-filter'

const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

/** To-do list (specs/F030-todo-list, specs/.done.F037-todo). `?open=<id>` opens that to-do's dialog. */
function TodoPage() {
  const { user, isMobile } = useShellContext()
  const userId = user?.id
  const today = useToday()
  const { todos, limit, status, retry, refresh, create, update, setDone, schedule, unschedule, remove } = useTodos(userId)
  const { categories, status: categoriesStatus, reload: reloadCategories } = useTaskCategories(userId)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isDoneOpen, setIsDoneOpen] = useState(false)
  // Once loaded it stays up to date while folded, so its count is never stale.
  const [hasOpenedDone, setHasOpenedDone] = useState(false)
  const done = useDoneTodos(userId, hasOpenedDone)
  const [editing, setEditing] = useState<Todo | null>(null)
  const [scheduling, setScheduling] = useState<Todo | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Todo | null>(null)
  const [optionsId, setOptionsId] = useState<string | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [isDeleting, startDeleting] = useTransition()
  const [searchParams, setSearchParams] = useSearchParams()
  const openId = searchParams.get('open')
  const focusTargetsRef = useRef<string[] | null>(null)

  const openTodos = applyFilters(todos, filters, today)
  const shown = isDoneOpen ? [...openTodos, ...done.todos] : openTodos
  const counts = Object.fromEntries(OPEN_VIEWS.map(({ id }) => [id, todosInView(todos, id, today).length])) as Record<TodoView, number>
  const activeFilters = countActiveFilters(filters)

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
    const index = shown.findIndex((todo) => todo.id === todoId)
    const neighbours = [shown[index + 1], shown[index - 1]].filter(Boolean)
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
    if (scheduling) focusTargetsRef.current = [todoEditId(scheduling.id), QUICK_ADD_ID]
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

  const handleChangePriority = async (todo: Todo, priority: TodoPriority | null) => {
    try {
      await update(todo.id, { ...toTodoRequest(todo), priority })
      setPageError(null)
      done.reload()
    } catch (err) {
      handleWriteError(err, "Couldn't update the to-do. Please try again.")
    }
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
      // Deleted from its own dialog: that closes too.
      if (editing?.id === todo.id) {
        setEditing(null)
        if (openId) clearOpenParam()
      }
    })
  }

  const actions: TodoActionHandlers = {
    onChangePriority: (todo, priority) => void handleChangePriority(todo, priority),
    onSchedule: setScheduling,
    onEdit: setEditing,
    onDelete: setPendingDelete,
  }

  const renderRow = (todo: Todo) => (
    <TodoRow
      key={todo.id}
      todo={todo}
      today={today}
      categoryName={categories.find((category) => category.id === todo.categoryId)?.name}
      onToggleDone={handleToggleDone}
      onEdit={setEditing}
      menu={<TodoRowMenu todo={todo} isMobile={isMobile} onOpenCard={(picked) => setOptionsId(picked.id)} {...actions} />}
    />
  )

  const quickAdd =
    status === 'ready' ? (
      <div className={styles.add}>
        <TodoQuickAdd inputId={QUICK_ADD_ID} onAdd={handleAdd} />
        {todos.length >= limit ? <p className={styles.note}>{todoLimitMessage(limit)}</p> : null}
      </div>
    ) : null

  return (
    <>
      <PageHeader
        actions={
          status === 'ready' ? (
            <button
              type="button"
              className="ui-btn ui-btn-ghost"
              aria-expanded={isFilterOpen}
              aria-controls={isFilterOpen ? FILTER_ID : undefined}
              onClick={() => setIsFilterOpen(!isFilterOpen)}
            >
              Filter
              {activeFilters > 0 ? (
                <span className={styles.badge}>
                  {activeFilters}
                  <span className="visually-hidden"> active</span>
                </span>
              ) : null}
            </button>
          ) : undefined
        }
      >
        <h1>To-do</h1>
        <p className={styles.subtitle}>
          Keep your to-dos here. {isMobile ? 'Schedule them onto your day' : 'On Today, drag them onto your day'}, do them, then mark them done.
        </p>
      </PageHeader>
      <section className={styles.page} aria-label="Your to-dos">
        {isFilterOpen && status === 'ready' ? (
          <div className={styles.filter}>
            <TodoToolbar id={FILTER_ID} counts={counts} filters={filters} categories={categories} onFiltersChange={setFilters} />
          </div>
        ) : null}
        {/* Phones: the field sits at the bottom, above the tabs. */}
        {isMobile ? null : quickAdd}

        <div className={styles.scroll}>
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
            <div className="ui-load-error" role="alert">
              <span>Couldn&apos;t load your to-dos.</span>
              <button type="button" className="ui-btn" onClick={retry}>
                Retry
              </button>
            </div>
          ) : null}

          {status === 'ready' ? (
            <>
              {openTodos.length > 0 ? <ul className={styles.list}>{openTodos.map(renderRow)}</ul> : null}
              {openTodos.length === 0 ? <p className={styles.note}>{todos.length === 0 ? 'Nothing to do yet.' : 'No to-dos here.'}</p> : null}
              <DoneTodos
                isOpen={isDoneOpen}
                onToggle={() => {
                  setIsDoneOpen(!isDoneOpen)
                  setHasOpenedDone(true)
                }}
                done={done}
                renderRow={renderRow}
              />
            </>
          ) : null}
        </div>

        {isMobile ? quickAdd : null}
      </section>

      {isMobile ? (
        <TodoOptionsCard todo={[...todos, ...done.todos].find((todo) => todo.id === optionsId)} onClose={() => setOptionsId(null)} {...actions} />
      ) : null}

      {editing ? (
        <TodoEditDialog
          key={editing.id}
          todo={editing}
          categories={categories}
          hasCategoriesError={categoriesStatus === 'error'}
          onRetryCategories={reloadCategories}
          onSave={(request) => handleSave(editing, request)}
          onDelete={() => setPendingDelete(editing)}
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
