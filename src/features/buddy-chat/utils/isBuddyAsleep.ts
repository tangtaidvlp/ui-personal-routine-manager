/** Buddy's face sleeps from 23:00 to 06:00, device time. */
export function isBuddyAsleep(hour = new Date().getHours()): boolean {
  return hour >= 23 || hour < 6
}
