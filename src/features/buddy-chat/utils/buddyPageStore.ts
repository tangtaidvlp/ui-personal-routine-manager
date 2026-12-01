import { useEffect, useRef } from 'react'
import type { BuddyPage } from '../types/buddyPage.ts'

const OTHER: BuddyPage = { kind: 'OTHER' }
let current: BuddyPage = OTHER

/** The page Buddy is told about with the next message. */
export function currentBuddyPage(): BuddyPage {
  return current
}

export function setBuddyPage(page: BuddyPage): void {
  current = page
}

/** A page calls this with what it shows; leaving the page resets to `OTHER`. */
export function useBuddyPage(page: BuddyPage): void {
  const pageRef = useRef(page)
  pageRef.current = page
  const { kind } = page
  const date = 'date' in page ? page.date : undefined
  const routineId = 'routineId' in page ? page.routineId : undefined
  useEffect(() => {
    setBuddyPage(pageRef.current)
    return () => setBuddyPage(OTHER)
    // `page` is rebuilt every render; re-run only when what it points at changes.
  }, [kind, date, routineId])
}
