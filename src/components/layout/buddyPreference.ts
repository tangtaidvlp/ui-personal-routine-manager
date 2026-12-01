/** Wide-screen Buddy panel shown/hidden choice, kept per device like the sidebar's (F024). First visit = open. */

export const BUDDY_OPEN_KEY = 'milos.buddy.open'

/** Only an explicit "false" means hidden; missing, unreadable or unexpected values mean open. Never throws. */
export function readBuddyOpen(storage: Pick<Storage, 'getItem'> | null | undefined): boolean {
  try {
    return storage?.getItem(BUDDY_OPEN_KEY) !== 'false'
  } catch {
    return true
  }
}

/** Write failures (private browsing, quota, blocked storage) are ignored. */
export function writeBuddyOpen(storage: Pick<Storage, 'setItem'> | null | undefined, value: boolean): void {
  try {
    storage?.setItem(BUDDY_OPEN_KEY, value ? 'true' : 'false')
  } catch {
    // The preference is a convenience; losing it is fine.
  }
}
