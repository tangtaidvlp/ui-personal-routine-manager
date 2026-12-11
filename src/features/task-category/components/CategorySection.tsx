import { useId, useState, useTransition, type CSSProperties, type FormEvent } from 'react'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import { ApiError } from '../../../lib/api.ts'
import PaletteSwatches from '../../palette/components/PaletteSwatches.tsx'
import { usePalette } from '../../palette/hooks/usePalette.ts'
import { resolveTaskColor } from '../../palette/utils/taskColor.ts'
import type { PaletteEntry } from '../../palette/types/palette.ts'
import { useTaskCategories } from '../hooks/useTaskCategories.ts'
import { CATEGORY_NAME_MAX, CATEGORY_TEXT_MAX, type TaskCategory, type TaskCategoryInput } from '../types/taskCategory.ts'
import styles from './CategorySection.module.css'

type CategoryFormProps = {
  initial?: TaskCategory
  palette: PaletteEntry[] | null
  onSave: (input: TaskCategoryInput) => Promise<void>
  onCancel: () => void
}

/** Add/edit form for one category. A refused save keeps what the user typed and shows the server's message. */
function CategoryForm({ initial, palette, onSave, onCancel }: CategoryFormProps) {
  const nameId = useId()
  const includesId = useId()
  const purposeId = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [includes, setIncludes] = useState(initial?.includes ?? '')
  const [purpose, setPurpose] = useState(initial?.purpose ?? '')
  const [color, setColor] = useState<string | null>(initial?.color ?? null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!name.trim()) {
      setError('Give this category a name.')
      return
    }
    setError(null)
    startSaving(async () => {
      try {
        await onSave({ name: name.trim(), includes: includes.trim(), purpose: purpose.trim(), color })
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't save the category. Please try again.")
      }
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor={nameId}>Name</label>
        <input id={nameId} type="text" value={name} maxLength={CATEGORY_NAME_MAX} autoFocus onChange={(event) => setName(event.target.value)} />
      </div>
      <div className={styles.field}>
        <label htmlFor={includesId}>Includes (optional)</label>
        <textarea id={includesId} value={includes} maxLength={CATEGORY_TEXT_MAX} rows={2} onChange={(event) => setIncludes(event.target.value)} />
      </div>
      <div className={styles.field}>
        <label htmlFor={purposeId}>Purpose (optional)</label>
        <textarea id={purposeId} value={purpose} maxLength={CATEGORY_TEXT_MAX} rows={2} onChange={(event) => setPurpose(event.target.value)} />
      </div>
      <div className={styles.field}>
        <span>Color</span>
        <PaletteSwatches value={color} onChange={setColor} palette={palette} allowCustom={false} />
      </div>
      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
      <div className={styles.formActions}>
        <button type="button" className="ui-btn ui-btn-ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </button>
        <button type="submit" className="ui-btn ui-btn-primary" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  )
}

/** Which form is open: a new category, an existing category's id, or none. */
type Editing = { kind: 'new' } | { kind: 'edit'; id: string } | null

/** Personal Setting: list, add, edit and delete the user's task categories (specs/F026 US2). */
function CategorySection({ userId }: { userId: string | undefined }) {
  const { categories, status, reload, create, update, remove } = useTaskCategories(userId)
  const { palette } = usePalette()
  const [editing, setEditing] = useState<Editing>(null)
  const [pendingDelete, setPendingDelete] = useState<TaskCategory | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, startDeleting] = useTransition()

  const handleConfirmDelete = () => {
    const category = pendingDelete
    if (!category) return
    startDeleting(async () => {
      try {
        await remove(category.id)
        setDeleteError(null)
      } catch (err) {
        setDeleteError(err instanceof ApiError ? err.message : "Couldn't delete the category. Please try again.")
      }
      setPendingDelete(null)
    })
  }

  return (
    <section className={`ui-card ${styles.card}`} aria-labelledby="pt-categories-title">
      <h2 id="pt-categories-title" className={styles.title}>Task categories</h2>
      <p className={styles.note}>Group your tasks to see where your time goes. Buddy uses the descriptions to pick a category.</p>

      {status === 'loading' ? (
        <p className={styles.note} role="status">
          Loading categories…
        </p>
      ) : null}

      {status === 'error' ? (
        <div className={styles.loadError} role="alert">
          <span>Couldn&apos;t load your categories.</span>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={reload}>
            Retry
          </button>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          {categories.length === 0 ? <p className={styles.note}>You have no categories yet.</p> : null}
          <ul className={styles.list}>
            {categories.map((category) => (
              <li key={category.id} className={styles.item}>
                {editing?.kind === 'edit' && editing.id === category.id ? (
                  <CategoryForm
                    initial={category}
                    palette={palette}
                    onSave={async (input) => {
                      await update(category.id, input)
                      setEditing(null)
                    }}
                    onCancel={() => setEditing(null)}
                  />
                ) : (
                  <>
                    <span className={styles.dot} style={resolveTaskColor(category.color, palette) as CSSProperties} aria-hidden="true" />
                    <div className={styles.text}>
                      <p className={styles.name}>{category.name}</p>
                      {category.includes ? <p className={styles.detail}>Includes: {category.includes}</p> : null}
                      {category.purpose ? <p className={styles.detail}>Purpose: {category.purpose}</p> : null}
                    </div>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className="ui-btn ui-btn-ghost"
                        onClick={() => setEditing({ kind: 'edit', id: category.id })}
                        disabled={editing !== null}
                        aria-label={`Edit category: ${category.name}`}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="ui-btn ui-btn-danger-text"
                        onClick={() => setPendingDelete(category)}
                        disabled={editing !== null}
                        aria-label={`Delete category: ${category.name}`}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
              </li>
            ))}
          </ul>

          {editing?.kind === 'new' ? (
            <CategoryForm
              palette={palette}
              onSave={async (input) => {
                await create(input)
                setEditing(null)
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div>
              <button type="button" className="ui-btn ui-btn-primary" onClick={() => setEditing({ kind: 'new' })} disabled={editing !== null}>
                Add category
              </button>
            </div>
          )}

          {deleteError ? (
            <p className={styles.error} role="alert">
              {deleteError}
            </p>
          ) : null}
        </>
      ) : null}

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        message={`Delete "${pendingDelete?.name ?? ''}"? Tasks in it become uncategorised.`}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </section>
  )
}

export default CategorySection
