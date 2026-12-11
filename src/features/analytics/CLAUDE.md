# analytics (F025)

Rationale: `specs/F025-usage-analytics/`.

- `AnalyticsPage`: one `GET /api/v1/users/{id}/analytics?days=7|30` per range; figures come from the server, no client math beyond the delta. States: loading, error, empty (`finishedDays = 0`).
- Low-use note when `appUseDays * 2 < finishedDays`; "Based on N finished days" when the account is younger than the range.
- Mounts `BuddyNoticedSection` with the same settings guard it had on Personal Target.
- Usage events: `features/app-events/api/appEvents.ts` `recordAppEvent` (fire-and-forget, errors swallowed), sent after a successful user action only, never for Buddy's own changes.
