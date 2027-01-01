import { useEffect, useRef, useState } from 'react'
import { PencilIcon } from '../../../components/icons/index.ts'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { formatDayMonthYear } from '../../../utils/formatDayMonthYear.ts'
import { createLesson, deleteLesson, fetchLessons, updateLesson } from '../api/lessons.ts'
import LessonForm from '../components/LessonForm.tsx'
import type { Lesson } from '../types/lesson.ts'
import { DEFAULT_LESSON_LIMIT } from '../utils/lessonRules.ts'
import styles from './LessonsPage.module.css'

type LoadStatus = 'loading' | 'ready' | 'error'

const WRITE_BUTTON_ID = 'lesson-write'
const PAPER_ID = 'lesson-paper'

/** Lessons: short notes the user keeps about themselves (specs/F029-self-lessons). Buddy does not read them yet. */
function LessonsPage() {
  const { user } = useShellContext()
  const userId = user?.id
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [limit, setLimit] = useState(DEFAULT_LESSON_LIMIT)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [reloadCount, setReloadCount] = useState(0)
  /** Which lesson's form is open. */
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  // The dialog returns focus to its opener; these cover an opener that is gone.
  const focusAfterRenderRef = useRef<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  /** A lesson was added at the end: bring it into view. */
  const shouldShowEndRef = useRef(false)

  useEffect(() => {
    if (!userId) {
      setStatus('error')
      return
    }
    let isActive = true
    setStatus('loading')
    fetchLessons(userId)
      .then((list) => {
        if (!isActive) return
        // Oldest first, like a notebook; the API sends the newest first.
        setLessons([...list.lessons].reverse())
        setLimit(list.limit)
        setStatus('ready')
      })
      .catch(() => isActive && setStatus('error'))
    return () => {
      isActive = false
    }
  }, [userId, reloadCount])

  useEffect(() => {
    const id = focusAfterRenderRef.current
    if (id) {
      focusAfterRenderRef.current = null
      document.getElementById(id)?.focus({ preventScroll: id === PAPER_ID })
    }
    if (shouldShowEndRef.current && scrollRef.current) {
      shouldShowEndRef.current = false
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  })

  /** The lesson is gone on the server (404): say so and show the real list. */
  const handleLessonGone = () => {
    setPageError('That lesson no longer exists. The list was refreshed.')
    setEditing(null)
    setReloadCount((count) => count + 1)
  }

  const handleCreate = async (text: string) => {
    if (!userId) return
    const created = await createLesson(userId, text)
    setLessons((current) => [...current, created])
    setPageError(null)
    // Not a control: after Enter the browser would draw a focus ring around it.
    focusAfterRenderRef.current = PAPER_ID
    shouldShowEndRef.current = true
    setEditing(null)
  }

  const handleUpdate = async (lessonId: string, text: string) => {
    if (!userId) return
    try {
      const updated = await updateLesson(userId, lessonId, text)
      setLessons((current) => current.map((lesson) => (lesson.id === lessonId ? updated : lesson)))
      setPageError(null)
      setEditing(null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) handleLessonGone()
      else throw err
    }
  }

  const handleDelete = async (lessonId: string) => {
    if (!userId) return
    try {
      await deleteLesson(userId, lessonId)
      setLessons((current) => current.filter((item) => item.id !== lessonId))
      setPageError(null)
      focusAfterRenderRef.current = WRITE_BUTTON_ID
      setEditing(null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) handleLessonGone()
      else throw err
    }
  }

  const isAtLimit = lessons.length >= limit
  const isReady = status === 'ready'

  return (
    <>
      <PageHeader>
        <h1>Lessons</h1>
        <p className={styles.subtitle}>Notes to yourself.</p>
      </PageHeader>
      <section className={styles.frame} aria-label="Your lessons">
        <div ref={scrollRef} className={styles.page}>
          {pageError ? (
            <p className={styles.pageError} role="alert">
              {pageError}
            </p>
          ) : null}

          <div id={PAPER_ID} tabIndex={-1} className={styles.paper}>
            <div className={styles.sheet}>
              {status === 'loading' ? (
                <p className={styles.message} role="status">
                  Loading lessons…
                </p>
              ) : null}

              {status === 'error' ? (
                <div className={styles.loadError} role="alert">
                  <span>Couldn&apos;t load your lessons.</span>
                  <button type="button" className="ui-btn" onClick={() => setReloadCount((n) => n + 1)}>
                    Retry
                  </button>
                </div>
              ) : null}

              {isReady && lessons.length > 0 ? (
                <ul className={styles.list}>
                  {lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <button
                        type="button"
                        className={styles.row}
                        onClick={() => setEditing(lesson)}
                      >
                        <span className={styles.dot} aria-hidden="true" />
                        <span className="visually-hidden">Change lesson:</span>
                        <span className={styles.date}>
                          {formatDayMonthYear(new Date(lesson.createdAt))}
                        </span>
                        <span className={styles.text}>
                          {lesson.text}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {isReady && !isAtLimit ? (
                <button type="button" className={`${styles.row} ${styles.hint}`} onClick={() => setEditing('new')}>
                  <span className={styles.dot} aria-hidden="true" />
                  <span className={styles.invitation}>What did you learn about yourself today?</span>
                </button>
              ) : null}

              {isReady && isAtLimit ? <p className={styles.message}>That&apos;s all {limit} lessons. Delete one to add another.</p> : null}
            </div>
          </div>
        </div>

        {isReady && !isAtLimit ? (
          <button type="button" id={WRITE_BUTTON_ID} className={`ui-btn ui-btn-primary ${styles.write}`} onClick={() => setEditing('new')} aria-label="Write a lesson">
            <PencilIcon size={17} />
            Write
          </button>
        ) : null}
      </section>

      {editing === 'new' ? <LessonForm onSave={handleCreate} onClose={() => setEditing(null)} /> : null}
      {editing && editing !== 'new' ? (
        <LessonForm
          initialText={editing.text}
          onSave={(text) => handleUpdate(editing.id, text)}
          onClose={() => setEditing(null)}
          onDelete={() => handleDelete(editing.id)}
        />
      ) : null}
    </>
  )
}

export default LessonsPage
