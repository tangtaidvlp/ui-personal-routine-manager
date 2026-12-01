/** What Buddy noticed (specs/F021 contracts/noticed-items-api.md). */

export type NoticedItem = {
  id: string
  /** `REPEATED_DROP`, `NO_PLAN_DAYS`, `COMPLETION_CHANGE` or `ALWAYS_DONE`; the UI shows `text`. */
  kind: string
  /** Plain text, never HTML. */
  text: string
  /** ISO date (YYYY-MM-DD) of the user's local day it was noticed. */
  noticedOn: string
}
