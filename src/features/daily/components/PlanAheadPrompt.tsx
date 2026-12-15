import styles from './PlanAheadPrompt.module.css'

type Props = {
  limitReached: boolean
  aheadPlanDays: number | null
  isPlanning: boolean
  failed: boolean
  onPlan: () => void
}

/** F028: the blank board of a future day that has no plan yet. */
function PlanAheadPrompt({ limitReached, aheadPlanDays, isPlanning, failed, onPlan }: Props) {
  return (
    <div className={styles.prompt}>
      {limitReached ? (
        <p>You've reached the limit of future days planning ({aheadPlanDays} days ahead).</p>
      ) : (
        <button type="button" className="ui-btn ui-btn-primary" onClick={onPlan} disabled={isPlanning}>
          {isPlanning ? 'Planning...' : 'Plan this day'}
        </button>
      )}
      {failed ? <p role="alert">Couldn't plan this day. Nothing was changed.</p> : null}
    </div>
  )
}

export default PlanAheadPrompt
