import { useEffect, useRef, useState, useTransition } from 'react'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { ApiError } from '../../../lib/api.ts'
import { createLesson, deleteLesson, fetchLessons, updateLesson } from '../api/lessons.ts'
import LessonForm from '../components/LessonForm.tsx'
import type { Lesson } from '../types/lesson.ts'
import { DEFAULT_LESSON_LIMIT, lessonLimitMessage } from '../utils/lessonRules.ts'
import styles from './LessonsPage.module.css'

type LoadStatus = 'loading' | 'ready' | 'error'
/** Which form is open: a new lesson, an existing lesson's id, or none. */
type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null

const ADD_BUTTON_ID = 'lessons-add'
const editButtonId = (lessonId: string) => `lessons-edit-${lessonId}`
const LESSON_NAME_LENGTH = 40
const lessonName = (lesson: Lesson) => lesson.text.slice(0, LESSON_NAME_LENGTH)
const formatCreatedDate = (iso: string) => (iso ? new Date(iso).toLocaleDateString() : '')

/** Lessons: short notes the user keeps about themselves (specs/F029-self-lessons). Buddy does not read them yet. */
function LessonsPage() {
  const { user } = useShellContext()
  const userId = user?.id
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [limit, setLimit] = useState(DEFAULT_LESSON_LIMIT)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [reloadCount, setReloadCount] = useState(0)
  const [editing, setEditing] = useState<Editing>(null)
  const [pendingDelete, setPendingDelete] = useState<Lesson | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)
  const [isDeleting, startDeleting] = useTransition()
  // After a form closes, focus goes back to the button that opened it.
  const focusAfterRenderRef = useRef<string | null>(null)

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
        setLessons(list.lessons)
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
      document.getElementById(id)?.focus()
    }
  })

  const closeForm = (focusId: string) => {
    focusAfterRenderRef.current = focusId
    setEditing(null)
  }

  /** The lesson is gone on the server (404): say so and show the real list. */
  const handleLessonGone = () => {
    setPageError('That lesson no longer exists. The list was refreshed.')
    setEditing(null)
    setPendingDelete(null)
    setReloadCount((count) => count + 1)
  }

  const handleCreate = async (text: string) => {
    if (!userId) return
    const created = await createLesson(userId, text)
    setLessons((current) => [created, ...current])
    setPageError(null)
    closeForm(ADD_BUTTON_ID)
  }

  const handleUpdate = async (lessonId: string, text: string) => {
    if (!userId) return
    try {
      const updated = await updateLesson(userId, lessonId, text)
      setLessons((current) => current.map((lesson) => (lesson.id === lessonId ? updated : lesson)))
      setPageError(null)
      closeForm(editButtonId(lessonId))
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) handleLessonGone()
      else throw err
    }
  }

  const handleConfirmDelete = () => {
    const lesson = pendingDelete
    if (!lesson || !userId) return
    startDeleting(async () => {
      try {
        await deleteLesson(userId, lesson.id)
        setLessons((current) => current.filter((item) => item.id !== lesson.id))
        setPageError(null)
        focusAfterRenderRef.current = ADD_BUTTON_ID
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) handleLessonGone()
        else setPageError(err instanceof ApiError ? err.message : "Couldn't delete the lesson. Please try again.")
      }
      setPendingDelete(null)
    })
  }

  const isAtLimit = lessons.length >= limit
  const isFormOpen = editing !== null

  return (
    <>
      <PageHeader>
        <h1>Lessons</h1>
      </PageHeader>
      <div className={styles.page}>
        <section className={`ui-card ${styles.card}`} aria-labelledby="lessons-title">
          <div className={styles.head}>
            <h2 id="lessons-title" className={styles.title}>
              Your lessons
            </h2>
            {status === 'ready' ? (
              <span className={styles.total}>
                {lessons.length} / {limit}
              </span>
            ) : null}
          </div>
          <p className={styles.note}>
            Lessons are notes about yourself: what you learned, what works for you. Buddy doesn&apos;t read them yet.
          </p>

          {status === 'loading' ? (
            <p className={styles.note} role="status">
              Loading lessons…
            </p>
          ) : null}

          {status === 'error' ? (
            <div className={styles.loadError} role="alert">
              <span>Couldn&apos;t load your lessons.</span>
              <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setReloadCount((n) => n + 1)}>
                Retry
              </button>
            </div>
          ) : null}

          {status === 'ready' ? (
            <>
              {lessons.length === 0 && editing?.kind !== 'new' ? (
                <p className={styles.note}>You haven&apos;t added any lessons yet.</p>
              ) : null}

              {lessons.length > 0 ? (
                <ul className={styles.list}>
                  {lessons.map((lesson) => (
                    <li key={lesson.id} className={styles.item}>
                      {editing?.kind === 'edit' && editing.id === lesson.id ? (
                        <LessonForm
                          initialText={lesson.text}
                          onSave={(text) => handleUpdate(lesson.id, text)}
                          onCancel={() => closeForm(editButtonId(lesson.id))}
                        />
                      ) : (
                        <>
                          <div className={styles.body}>
                            <p className={styles.text}>{lesson.text}</p>
                            <p className={styles.date}>Added {formatCreatedDate(lesson.createdAt)}</p>
                          </div>
                          <div className={styles.itemActions}>
                            <button
                              type="button"
                              id={editButtonId(lesson.id)}
                              className="ui-btn ui-btn-ghost"
                              onClick={() => setEditing({ kind: 'edit', id: lesson.id })}
                              disabled={isFormOpen}
                              aria-label={`Edit lesson: ${lessonName(lesson)}`}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="ui-btn ui-btn-danger-text"
                              onClick={() => setPendingDelete(lesson)}
                              disabled={isFormOpen}
                              aria-label={`Delete lesson: ${lessonName(lesson)}`}
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}

              {editing?.kind === 'new' ? (
                <LessonForm onSave={handleCreate} onCancel={() => closeForm(ADD_BUTTON_ID)} />
              ) : (
                <div className={styles.addRow}>
                  <button
                    type="button"
                    id={ADD_BUTTON_ID}
                    className="ui-btn ui-btn-primary"
                    onClick={() => setEditing({ kind: 'new' })}
                    disabled={isAtLimit || isFormOpen}
                  >
                    Add lesson
                  </button>
                  {isAtLimit ? <p className={styles.note}>{lessonLimitMessage(limit)}</p> : null}
                </div>
              )}

              {pageError ? (
                <p className={styles.error} role="alert">
                  {pageError}
                </p>
              ) : null}
            </>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        message="Delete this lesson?"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  )
}

export default LessonsPage
