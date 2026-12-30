import { formatDuration } from '../../../utils/formatDuration.ts'

/** Difference between actual and planned, phrased gently: "+30m", "−1h", "same as planned". */
export function formatDifference(actual: number, planned: number): string {
  const diff = actual - planned
  if (diff === 0) return 'same as planned'
  return `${diff > 0 ? '+' : '−'}${formatDuration(Math.abs(diff))}`
}
