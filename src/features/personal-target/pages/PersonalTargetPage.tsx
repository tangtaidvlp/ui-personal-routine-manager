import { useEffect, useRef, useState } from 'react'
import { PlusIcon } from '../../../components/icons/index.ts'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import PageSection from '../../../components/PageSection.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import { useBuddyPage } from '../../buddy-chat/utils/buddyPageStore.ts'
import { hasGoals, useBuddyChanges } from '../../buddy-chat/utils/buddyChanges.ts'
import { fetchUserSettings, saveUserSettings } from '../../settings/api/userSettings.ts'
import type { BuddyToneId } from '../../settings/types/settings.ts'
import { DEFAULT_BUDDY_TONE } from '../../settings/utils/settingsSchema.ts'
import { recordAppEvent } from '../../app-events/api/appEvents.ts'
import { createGoal, deleteGoal, fetchGoals, updateGoal } from '../api/goals.ts'
import CategorySection from '../../task-category/components/CategorySection.tsx'
import BuddyTonePicker from '../components/BuddyTonePicker.tsx'
import GoalForm from '../components/GoalForm.tsx'
import type { Goal, GoalInput, GoalReview } from '../types/goal.ts'
import { MAX_GOALS } from '../utils/goalRules.ts'
import styles from './PersonalTargetPage.module.css'

type LoadStatus = 'loading' | 'ready' | 'error'

const ADD_BUTTON_ID = 'goal-add'
const goalButtonId = (goalId: string) => `goal-${goalId}`

/**
 * Personal Setting (was Personal Target): the user's goals, task categories and Buddy's tone, which Buddy uses in every chat
 * (specs/.done.F013-personal-goals US1, specs/.done.F014-buddy-tone US1, contracts/ui.md). Goals Buddy proposes
 * in the shell panel are confirmed there and reload this list (F013 US4).
 */
function PersonalTargetPage() {
  const { user, isMobile } = useShellContext()
  const userId = user?.id
  const [goals, setGoals] = useState<Goal[]>([])
  const [limit, setLimit] = useState(MAX_GOALS)
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [reloadCount, setReloadCount] = useState(0)
  /** Which goal's form is open. */
  const [editing, setEditing] = useState<Goal | 'new' | null>(null)
  useBuddyPage({ kind: 'PERSONAL_TARGET' })
  const [tone, setTone] = useState<BuddyToneId>(DEFAULT_BUDDY_TONE)
  const [toneStatus, setToneStatus] = useState<LoadStatus>('loading')
  const [toneReloadCount, setToneReloadCount] = useState(0)
  // The dialog returns focus to its opener; these cover an opener that is gone.
  const focusAfterRenderRef = useRef<string | null>(null)

  useEffect(() => {
    if (!userId) {
      setStatus('error')
      return
    }
    let active = true
    setStatus('loading')
    fetchGoals(userId)
      .then((list) => {
        if (!active) return
        setGoals(list.goals)
        setLimit(list.limit)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    return () => {
      active = false
    }
  }, [userId, reloadCount])

  // The tone is an account setting (F014 research R1), read and saved here directly: a failed
  // save must not look applied, because Buddy reads the tone from the server (research R3).
  useEffect(() => {
    if (!userId) {
      setToneStatus('error')
      return
    }
    let active = true
    setToneStatus('loading')
    fetchUserSettings(userId)
      .then((view) => {
        if (!active) return
        setTone(view.settings.buddyTone)
        setToneStatus('ready')
      })
      .catch(() => active && setToneStatus('error'))
    return () => {
      active = false
    }
  }, [userId, toneReloadCount])

  // A goal confirmed in Buddy chat (F013 US4, published as GOALS by the panel): reload the list without
  // the loading state, so an open form isn't closed. A failed reload shows the usual error with Retry.
  const refreshGoals = () => {
    if (!userId) return
    fetchGoals(userId)
      .then((list) => {
        setGoals(list.goals)
        setLimit(list.limit)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }

  useBuddyChanges((changes) => {
    if (hasGoals(changes)) refreshGoals()
  })

  const handleToneChange = async (next: BuddyToneId) => {
    if (!userId) throw new Error('Not signed in')
    const view = await saveUserSettings(userId, { buddyTone: next })
    setTone(view.settings.buddyTone)
  }

  useEffect(() => {
    const id = focusAfterRenderRef.current
    if (id) {
      focusAfterRenderRef.current = null
      document.getElementById(id)?.focus()
    }
  })

  // Buddy checks the goal on save (US5): a refusal goes back to the form, which stays open.
  const handleCreate = async (input: GoalInput): Promise<GoalReview | null> => {
    if (!userId) return null
    const result = await createGoal(userId, input)
    if (result.goal === null) return result.review
    const created = result.goal
    setGoals((current) => [...current, created])
    recordAppEvent(userId, 'GOAL_EDITED')
    // At the limit the Add button that opened the dialog is gone.
    focusAfterRenderRef.current = goalButtonId(created.id)
    setEditing(null)
    return null
  }

  const handleUpdate = async (goalId: string, input: GoalInput): Promise<GoalReview | null> => {
    if (!userId) return null
    const result = await updateGoal(userId, goalId, input)
    if (result.goal === null) return result.review
    const updated = result.goal
    recordAppEvent(userId, 'GOAL_EDITED')
    setGoals((current) => current.map((goal) => (goal.id === goalId ? updated : goal)))
    setEditing(null)
    return null
  }

  const handleDelete = async (goalId: string) => {
    if (!userId) return
    await deleteGoal(userId, goalId)
    setGoals((current) => current.filter((item) => item.id !== goalId))
    focusAfterRenderRef.current = ADD_BUTTON_ID
    setEditing(null)
  }

  const atLimit = goals.length >= limit

  return (
    <>
      <PageHeader>
        <h1>Personal setting</h1>
      </PageHeader>
      <div className={styles.page}>
        <PageSection
          title="Your goals"
          note={`Buddy keeps these in mind. Up to ${limit}.`}
          action={
            status === 'ready' && !atLimit ? (
              <button type="button" id={ADD_BUTTON_ID} className={`ui-btn ${styles.add}`} onClick={() => setEditing('new')} aria-label="Add a goal">
                <PlusIcon size={16} />
                Add
              </button>
            ) : null
          }
        >
          {status === 'loading' ? (
            <p className={styles.note} role="status">
              Loading goals…
            </p>
          ) : null}

          {status === 'error' ? (
            <div className={styles.loadError} role="alert">
              <span>Couldn&apos;t load your goals.</span>
              <button type="button" className="ui-btn" onClick={() => setReloadCount((n) => n + 1)}>
                Retry
              </button>
            </div>
          ) : null}

          {status === 'ready' ? (
            <>
              {goals.length === 0 ? <p className={styles.note}>You haven&apos;t set any goals yet.</p> : null}
              {goals.length > 0 ? (
                <ul className={styles.goals}>
                  {goals.map((goal) => (
                    <li key={goal.id}>
                      <button
                        type="button"
                        id={goalButtonId(goal.id)}
                        className={styles.goal}
                        onClick={() => setEditing(goal)}
                        aria-label={`Change goal: ${goal.goal}`}
                        aria-describedby={goal.howToHelp ? `${goalButtonId(goal.id)}-help` : undefined}
                      >
                        <span>{goal.goal}</span>
                        {goal.howToHelp ? (
                          <span id={`${goalButtonId(goal.id)}-help`} className={styles.help}>
                            {goal.howToHelp}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
              {atLimit ? <p className={styles.note}>That&apos;s all {limit} goals. Delete one to add another.</p> : null}
            </>
          ) : null}
        </PageSection>

        <CategorySection userId={userId} isMobile={isMobile} />

        <PageSection title="How Buddy talks" note="Pick the one you like. You can change it any time.">
          {toneStatus === 'loading' ? (
            <p className={styles.note} role="status">
              Loading tone…
            </p>
          ) : null}
          {toneStatus === 'error' ? (
            <div className={styles.loadError} role="alert">
              <span>Couldn&apos;t load Buddy&apos;s tone.</span>
              <button type="button" className="ui-btn" onClick={() => setToneReloadCount((n) => n + 1)}>
                Retry
              </button>
            </div>
          ) : null}
          {toneStatus === 'ready' ? <BuddyTonePicker value={tone} onChange={handleToneChange} /> : null}
        </PageSection>
      </div>

      {editing === 'new' ? <GoalForm onSave={handleCreate} onClose={() => setEditing(null)} /> : null}
      {editing && editing !== 'new' ? (
        <GoalForm
          initial={{ goal: editing.goal, howToHelp: editing.howToHelp }}
          onSave={(input) => handleUpdate(editing.id, input)}
          onClose={() => setEditing(null)}
          onDelete={() => handleDelete(editing.id)}
        />
      ) : null}
    </>
  )
}

export default PersonalTargetPage
