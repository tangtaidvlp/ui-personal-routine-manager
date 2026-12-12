/** Minutes as hours with one decimal: 90 -> "1.5 h". */
export const formatHours = (minutes: number) => `${(minutes / 60).toFixed(1)} h`
