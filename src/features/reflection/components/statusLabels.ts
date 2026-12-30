import type { ComparisonStatus } from '../types/reflection.ts'
import styles from './statusChip.module.css'

export const STATUS_LABEL: Record<ComparisonStatus, string> = {
  AS_PLANNED: 'As planned',
  CHANGED: 'Changed',
  SKIPPED: 'Skipped',
  UNPLANNED: 'Unplanned',
}

export const STATUS_CLASS: Record<ComparisonStatus, string> = {
  AS_PLANNED: `${styles.chip} ${styles.asPlanned}`,
  CHANGED: `${styles.chip} ${styles.changed}`,
  SKIPPED: `${styles.chip} ${styles.skipped}`,
  UNPLANNED: `${styles.chip} ${styles.unplanned}`,
}
