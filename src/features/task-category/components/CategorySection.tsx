import { useId, useState, useTransition, type CSSProperties } from 'react'
import EditDialog from '../../../components/EditDialog.tsx'
import { PlusIcon } from '../../../components/icons/index.ts'
import PageSection from '../../../components/PageSection.tsx'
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
  onClose: () => void
  /** Only for a category that exists; rejects when it couldn't be deleted. */
  onDelete?: () => Promise<void>
}

/** Add/edit dialog for one category. A refused save keeps what the user typed and shows the server's message. */
function CategoryForm({ initial, palette, onSave, onClose, onDelete }: CategoryFormProps) {
  const includesId = useId()
  const purposeId = useId()
  const [name, setName] = useState(initial?.name ?? '')
  const [includes, setIncludes] = useState(initial?.includes ?? '')
  const [purpose, setPurpose] = useState(initial?.purpose ?? '')
  const [color, setColor] = useState<string | null>(initial?.color ?? null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, startSaving] = useTransition()

  const handleSave = () => {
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
    <EditDialog
      title={initial ? 'Edit category' : 'Add a category'}
      onClose={onClose}
      onSave={handleSave}
      isSaving={isSaving}
      error={error}
      deletion={
        initial && onDelete
          ? {
              message: `Delete "${initial.name}"? Tasks in it will have no category.`,
              failureMessage: "Couldn't delete the category. Please try again.",
              onDelete,
            }
          : undefined
      }
    >
      <div className="ui-field">
        <input
          type="text"
          className={styles.name}
          aria-label="Category name"
          placeholder="Category name"
          data-autofocus
          value={name}
          maxLength={CATEGORY_NAME_MAX}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <div className="ui-field">
        <label htmlFor={includesId}>Includes (optional)</label>
        <textarea
          id={includesId}
          value={includes}
          maxLength={CATEGORY_TEXT_MAX}
          rows={2}
          placeholder="For example: workouts, walking, sports"
          onChange={(event) => setIncludes(event.target.value)}
        />
      </div>
      <div className="ui-field">
        <label htmlFor={purposeId}>Purposes (optional)</label>
        <textarea
          id={purposeId}
          value={purpose}
          maxLength={CATEGORY_TEXT_MAX}
          rows={2}
          placeholder="For example: keeps my energy up"
          onChange={(event) => setPurpose(event.target.value)}
        />
      </div>
      <div className="ui-field">
        <span>Colour</span>
        <PaletteSwatches value={color} onChange={setColor} palette={palette} allowCustom={false} />
      </div>
    </EditDialog>
  )
}

type CategorySectionProps = {
  userId: string | undefined
  isMobile?: boolean
}

/** Personal Setting: the user's task categories as buttons; each opens its form (specs/F026 US2). */
function CategorySection({ userId, isMobile = false }: CategorySectionProps) {
  const { categories, status, reload, create, update, remove } = useTaskCategories(userId)
  const { palette } = usePalette()
  /** Which category's form is open. */
  const [editing, setEditing] = useState<TaskCategory | 'new' | null>(null)
  const addId = useId()

  const handleDelete = async (categoryId: string) => {
    await remove(categoryId)
    setEditing(null)
    // Its button is gone; wait for the dialog to close first.
    requestAnimationFrame(() => document.getElementById(addId)?.focus())
  }

  return (
    <PageSection title="Categories" note={`${isMobile ? 'Tap' : 'Click'} one to change it.`}>
      {status === 'loading' ? (
        <p className={styles.note} role="status">
          Loading categories…
        </p>
      ) : null}

      {status === 'error' ? (
        <div className={styles.loadError} role="alert">
          <span>Couldn&apos;t load your categories.</span>
          <button type="button" className="ui-btn" onClick={reload}>
            Retry
          </button>
        </div>
      ) : null}

      {status === 'ready' ? (
        <>
          {categories.length === 0 ? <p className={styles.note}>You have no categories yet.</p> : null}
          <div className={styles.list}>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={styles.category}
                style={resolveTaskColor(category.color, palette) as CSSProperties}
                onClick={() => setEditing(category)}
                aria-label={`Change category: ${category.name}`}
              >
                {category.name}
              </button>
            ))}
            <button type="button" id={addId} className={`ui-btn ${styles.add}`} onClick={() => setEditing('new')} aria-label="Add a category">
              <PlusIcon size={16} />
              Add
            </button>
          </div>
        </>
      ) : null}

      {editing === 'new' ? (
        <CategoryForm
          palette={palette}
          onSave={async (input) => {
            await create(input)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {editing && editing !== 'new' ? (
        <CategoryForm
          initial={editing}
          palette={palette}
          onSave={async (input) => {
            await update(editing.id, input)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
          onDelete={() => handleDelete(editing.id)}
        />
      ) : null}
    </PageSection>
  )
}

export default CategorySection
