const MINUTES_PER_DAY = 1440
const SNAP_MINUTES = 5

/** The start (minutes from 00:00) of a block dropped at `offsetY`: snapped to 5 minutes and ending by 24:00. */
export function dropStartMinutes(offsetY: number, minutesPerPixel: number, durationMinutes: number): number {
  const snapped = Math.round((offsetY * minutesPerPixel) / SNAP_MINUTES) * SNAP_MINUTES
  const latest = Math.floor((MINUTES_PER_DAY - durationMinutes) / SNAP_MINUTES) * SNAP_MINUTES
  return Math.max(0, Math.min(snapped, latest))
}
