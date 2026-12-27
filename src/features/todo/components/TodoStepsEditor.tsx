import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { STEPS_MAX } from '../utils/todoRules.ts'
import type { TodoStep } from '../types/todo.ts'
import styles from './TodoStepsEditor.module.css'

/** `key` identifies a row while it is edited and reordered; it is not sent. */
export type DraftStep = TodoStep & { key: number }

type TodoStepsEditorProps = {
  steps: DraftStep[]
  /** Text typed for a step not added yet; the owner saves it too. */
  newText: string
  onChange: (steps: DraftStep[]) => void
  onNewTextChange: (text: string) => void
  onAdd: () => void
}

const NEW_STEP_ID = 'todo-new-step'
const textId = (key: number) => `todo-step-${key}`
const moveId = (key: number, offset: -1 | 1) => `todo-step-${key}-${offset < 0 ? 'up' : 'down'}`

/** Checklist steps: add, edit, tick, remove and reorder with buttons. */
function TodoStepsEditor({ steps, newText, onChange, onNewTextChange, onAdd }: TodoStepsEditorProps) {
  const focusIdsRef = useRef<string[]>([])
  const [announcement, setAnnouncement] = useState('')

  // A moved or removed row loses focus: put it on the first of these that can take it.
  useEffect(() => {
    const target = focusIdsRef.current
      .map((id) => document.getElementById(id) as HTMLButtonElement | null)
      .find((element) => element && !element.disabled)
    focusIdsRef.current = []
    target?.focus()
  })

  const patch = (key: number, change: Partial<TodoStep>) =>
    onChange(steps.map((step) => (step.key === key ? { ...step, ...change } : step)))

  const move = (index: number, offset: -1 | 1) => {
    const next = [...steps]
    const [step] = next.splice(index, 1)
    next.splice(index + offset, 0, step)
    focusIdsRef.current = [moveId(step.key, offset), textId(step.key)]
    setAnnouncement(`Step moved to position ${index + offset + 1} of ${steps.length}`)
    onChange(next)
  }

  const remove = (index: number) => {
    const next = steps.filter((_, position) => position !== index)
    const neighbour = next[index] ?? next[index - 1]
    focusIdsRef.current = [neighbour ? textId(neighbour.key) : NEW_STEP_ID]
    onChange(next)
  }

  // Enter adds a step instead of saving the dialog.
  const addOnEnter = (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    onAdd()
  }

  return (
    <fieldset className={styles.steps}>
      <legend className={styles.legend}>Steps</legend>
      <ul className={styles.list}>
        {steps.map((step, index) => (
          <li key={step.key} className={styles.step}>
            <input
              type="checkbox"
              className={styles.check}
              checked={step.done}
              onChange={(event) => patch(step.key, { done: event.target.checked })}
              aria-label={`Step ${index + 1} done`}
            />
            <input
              id={textId(step.key)}
              type="text"
              className={styles.text}
              value={step.text}
              onChange={(event) => patch(step.key, { text: event.target.value })}
              onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
              aria-label={`Step ${index + 1} text`}
            />
            <span className={styles.actions}>
              <button type="button" id={moveId(step.key, -1)} className="ui-icon-btn" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move step ${index + 1} up`}>
                ↑
              </button>
              <button type="button" id={moveId(step.key, 1)} className="ui-icon-btn" onClick={() => move(index, 1)} disabled={index === steps.length - 1} aria-label={`Move step ${index + 1} down`}>
                ↓
              </button>
              <button type="button" className="ui-icon-btn" onClick={() => remove(index)} aria-label={`Remove step ${index + 1}`}>
                ×
              </button>
            </span>
          </li>
        ))}
      </ul>
      {steps.length < STEPS_MAX ? (
        <div className={styles.step}>
          <input
            id={NEW_STEP_ID}
            type="text"
            className={styles.text}
            value={newText}
            onChange={(event) => onNewTextChange(event.target.value)}
            onKeyDown={addOnEnter}
            aria-label="New step"
            placeholder="New step"
          />
          <button type="button" className="ui-btn" onClick={onAdd}>
            Add step
          </button>
        </div>
      ) : null}
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
    </fieldset>
  )
}

export default TodoStepsEditor
