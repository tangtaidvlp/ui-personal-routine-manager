# analytics (F025)

Rationale: `specs/F025-usage-analytics/`.

- `AnalyticsPage`: one `GET /api/v1/users/{id}/analytics?days=7|30` per range; figures come from the server, no client math beyond the delta. States: loading, error, empty (`finishedDays = 0`).
- Low-use note when `appUseDays * 2 < finishedDays`; "Based on N finished days" when the account is younger than the range.
- Mounts `BuddyNoticedSection` with the same settings guard it had on Personal Setting.
- Usage events: `features/app-events/api/appEvents.ts` `recordAppEvent` (fire-and-forget, errors swallowed), sent after a successful user action only, never for Buddy's own changes.
- F026: `CategoryTime` ("How your time went") shows `categoryTotals` + per-day `categories` (done minutes); both optional (older backend), hidden when empty. Each category is coloured by its own `categoryTotals[].color` (palette entry via `resolveTaskColor`, light/dark through the `--task-*` variables); null colour (Uncategorised) = neutral. `formatHours` in `src/utils/formatHours.ts` (shared with the board's day overview).
