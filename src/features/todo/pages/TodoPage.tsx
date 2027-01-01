import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { useToday } from '../../../hooks/useToday.ts'
import { ApiError } from '../../../lib/api.ts'
import { affectsTodos, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { useTaskCategories } from '../../task-category/hooks/useTaskCategories.ts'
import { fetchTodo } from '../api/todos.ts'
import DoneTodos from '../components/DoneTodos.tsx'
import TodoList from '../components/TodoList.tsx'
import TodoQuickAdd from '../components/TodoQuickAdd.tsx'
import TodoToolbar from '../components/TodoToolbar.tsx'
import { useDoneTodos } from '../hooks/useDoneTodos.ts'
import { TODO_GONE, useTodos } from '../hooks/useTodos.ts'
import type { Todo, TodoRequest } from '../types/todo.ts'
import { todoLimitMessage } from '../utils/todoRules.ts'
import { applyFilters, countActiveFilters, DEFAULT_FILTERS, OPEN_VIEWS, todosInView, type TodoView } from '../utils/todoViews.ts'
import styles from './TodoPage.module.css'

const QUICK_ADD_ID = 'todo-quick-add'
const FILTER_ID = 'todo-filter'

const errorMessage = (err: unknown, fallback: string) => (err instanceof ApiError ? err.message : fallback)

/** To-do list (specs/F030-todo-list, specs/.done.F037-todo). `?open=<id>` opens that to-do's dialog, or Done when it is finished. */
function TodoPage() {
  const { user, isMobile } = useShellContext()
  const userId = user?.id
  const today = useToday()
  const { todos, limit, status, retry, refresh, create, update, setDone, schedule, unschedule, remove } = useTodos(userId)
  const categories = useTaskCategories(userId)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [isDoneOpen, setIsDoneOpen] = useState(false)
  const done = useDoneTodos(userId)
  /** The to-do of `?open=<id>`. */
  const [linked, setLinked] = useState<Todo | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const openId = searchParams.get('open')

  const openTodos = applyFilters(todos, filters, today)
  const counts = Object.fromEntries(OPEN_VIEWS.map(({ id }) => [id, todosInView(todos, id, today).length])) as Record<TodoView, number>
  const activeFilters = countActiveFilters(filters)

  useBuddyChanges((changes) => {
    if (!affectsTodos(changes)) return
    void refresh()
    done.reload()
  })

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
      .then((todo) => {
        if (!isActive) return
        if (todo.done) {
          setIsDoneOpen(true)
          clearOpenParam()
        } else setLinked(todo)
      })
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

  const handleAdd = async (request: TodoRequest) => {
    await create(request)
    setPageError(null)
  }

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
            <TodoToolbar id={FILTER_ID} counts={counts} filters={filters} categories={categories.categories} onFiltersChange={setFilters} />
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
              <TodoList
                todos={openTodos}
                writes={{ update, setDone, schedule, unschedule, remove }}
                categories={categories}
                today={today}
                scheduleDate={today}
                isMobile={isMobile}
                quickAddId={QUICK_ADD_ID}
                onFinished={done.reload}
                onMessage={setPageError}
                linked={linked}
                onLinkedClose={() => {
                  setLinked(null)
                  clearOpenParam()
                }}
              />
              {openTodos.length === 0 ? <p className={styles.note}>{todos.length === 0 ? 'Nothing to do yet.' : 'No to-dos here.'}</p> : null}
              <DoneTodos isOpen={isDoneOpen} onToggle={() => setIsDoneOpen(!isDoneOpen)} done={done} />
            </>
          ) : null}
        </div>

        {isMobile ? quickAdd : null}
      </section>

    </>
  )
}

export default TodoPage
