import { useId, useRef, useState, useTransition } from 'react'
import EditDialog from '../../../components/EditDialog.tsx'
import { ApiError } from '../../../lib/api.ts'
import type { GoalInput, GoalReview } from '../types/goal.ts'
import { GOAL_MAX, HELP_MAX, validateGoal } from '../utils/goalRules.ts'
import styles from './GoalForm.module.css'

/** The remaining characters show from this share of the limit. */
const NEAR_LIMIT = 0.9

function CharactersLeft({ length, max }: { length: number; max: number }) {
  return length >= max * NEAR_LIMIT ? <span className={styles.left}>{max - length} left</span> : null
}

type GoalFormProps = {
  /** The goal being edited; empty for a new goal. */
  initial?: GoalInput
  /** Saves the goal. Resolves with Buddy's review when Buddy refused it (US5); throws (ApiError) on other refusals. */
  onSave: (input: GoalInput) => Promise<GoalReview | null>
  onClose: () => void
  /** Only for a goal that exists; rejects when it couldn't be deleted. */
  onDelete?: () => Promise<void>
}

/**
 * Add/edit dialog for one goal (specs/F013 contracts/ui.md "Add/Edit form"). A refused save keeps
 * what the user typed and shows the server's message. Buddy checks the goal on save (US5): a
 * refusal shows Buddy's reason and a suggestion the user can put into the form.
 */
function GoalForm({ initial, onSave, onClose, onDelete }: GoalFormProps) {
  const helpId = useId()
  const goalRef = useRef<HTMLInputElement>(null)
  const [goal, setGoal] = useState(initial?.goal ?? '')
  const [help, setHelp] = useState(initial?.howToHelp ?? '')
  const [error, setError] = useState<string | null>(null)
  const [review, setReview] = useState<GoalReview | null>(null)
  const [isSaving, startSaving] = useTransition()

  const handleSave = () => {
    const result = validateGoal(goal, help)
    if (!result.ok) {
      setError(result.message)
      return
    }
    setError(null)
    setReview(null)
    startSaving(async () => {
      try {
        const refusal = await onSave(result.value)
        if (refusal) setReview(refusal)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Couldn't save the goal. Please try again.")
      }
    })
  }

  const applySuggestion = () => {
    const suggestion = review?.suggestion
    if (!suggestion) return
    setGoal(suggestion.goal)
    setHelp(suggestion.howToHelp ?? '')
    setReview(null)
    goalRef.current?.focus()
  }

  return (
    <EditDialog
      title={initial ? 'Edit goal' : 'Add a goal'}
      onClose={onClose}
      onSave={handleSave}
      isSaving={isSaving}
      savingLabel="Checking…"
      error={error}
      deletion={onDelete ? { message: 'Delete this goal?', failureMessage: "Couldn't delete the goal. Please try again.", onDelete } : undefined}
    >
      <div className="ui-field">
        <input
          ref={goalRef}
          type="text"
          className={styles.goal}
          aria-label="Goal"
          data-autofocus
          value={goal}
          maxLength={GOAL_MAX}
          required
          onChange={(event) => setGoal(event.target.value)}
          placeholder="For example: run a 10k by March"
        />
        <CharactersLeft length={goal.length} max={GOAL_MAX} />
      </div>
      <div className="ui-field">
        <label htmlFor={helpId}>How should Buddy help? (optional)</label>
        <textarea
          id={helpId}
          value={help}
          maxLength={HELP_MAX}
          rows={2}
          onChange={(event) => setHelp(event.target.value)}
          placeholder="For example: keep me training 3 times a week"
        />
        <CharactersLeft length={help.length} max={HELP_MAX} />
      </div>
      {isSaving ? (
        <p className="visually-hidden" role="status">
          Buddy is checking your goal…
        </p>
      ) : null}
      {review ? (
        <div className={styles.review} role="alert">
          <p className={styles.strong}>Buddy can&apos;t save this goal yet</p>
          <p>{review.reason}</p>
          {review.suggestion ? (
            <>
              <p>
                Try: <span className={styles.strong}>{review.suggestion.goal}</span>
              </p>
              {review.suggestion.howToHelp ? <p className={styles.help}>{review.suggestion.howToHelp}</p> : null}
              <button type="button" className="ui-btn" onClick={applySuggestion}>
                Use suggestion
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </EditDialog>
  )
}

export default GoalForm
