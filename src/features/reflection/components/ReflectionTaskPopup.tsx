import FormDialog from '../../../components/FormDialog.tsx'
import type { ComparisonItem } from '../types/reflection.ts'
import { formatDuration } from '../../../utils/formatDuration.ts'
import { STATUS_CLASS, STATUS_LABEL } from './statusLabels.ts'
import styles from './ReflectionTaskPopup.module.css'

type Props = {
  /** The comparison row of the tapped reality task; null = closed. */
  item: ComparisonItem | null
  onEdit: () => void
  onClose: () => void
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

/** F007 FR-012a: on narrow screens, tapping a reality task shows how it compares to the plan. */
function ReflectionTaskPopup({ item, onEdit, onClose }: Props) {
  if (!item || !item.actual) {
    return null
  }
  const { planned, actual, status } = item
  const renamed = planned && planned.name !== actual.name

  return (
    <FormDialog
      isOpen
      onClose={onClose}
      title={actual.name}
      footer={
        <button type="button" className="ui-btn ui-btn-primary" onClick={onEdit}>
          Edit
        </button>
      }
    >
      <div>
        <span className={STATUS_CLASS[status]}>{STATUS_LABEL[status]}</span>
        {renamed ? <p className={styles.sub}>Planned as {planned.name}</p> : null}
        <dl className={styles.grid}>
          {planned ? <Row label="Plan" value={`${planned.startTime} · ${formatDuration(planned.durationMinutes)}`} /> : null}
          <Row label="Reality" value={`${actual.startTime} · ${formatDuration(actual.durationMinutes)}`} />
        </dl>
        {status === 'UNPLANNED' ? <p className={styles.sub}>Not in your plan — nice that you made room for it.</p> : null}
      </div>
    </FormDialog>
  )
}

export default ReflectionTaskPopup
