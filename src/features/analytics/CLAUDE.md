# analytics (F025)

Rationale: `specs/F025-usage-analytics/`.

- `AnalyticsPage`: one `GET /api/v1/users/{id}/analytics?days=7|30` per range. Order (F040): trust bars, Well done, Worth noting, Your week, Where your time went, What Buddy noticed; each a `components/PageSection`. States: loading, error, empty (`finishedDays = 0`, no figures).
- `utils/analyticsStory.ts` makes every sentence and sum, and is the only place for them. Only what the API sends is shown (`specs/.done.F040-analytics/` FR-002: no marked tasks, start times or category trends).
- Under 55% of days opened: "Too little to go on yet." and only the start is praised. A week always has seven columns ("Thu 03/12"), empty ones for days the API leaves out (before the account); 30 days have thirty thin columns, a date under every seventh, figures on hover (F046).
- `components/DayColumns.tsx`: bars of plain elements, each `role="img"` with its figures as name (FR-003). `StoryList` folds after three rows.
- Mounts `BuddyNoticedSection` with the same settings guard it had on Personal Setting.
- Usage events: `features/app-events/api/appEvents.ts` `recordAppEvent` (fire-and-forget, errors swallowed), sent after a successful user action only, never for Buddy's own changes.
- F026: `TimeSection` ("Where your time went") shows `categoryTotals` + per-day `categories` (done minutes); both optional (older backend), hidden when empty. Each category is coloured by its own `categoryTotals[].color` (palette entry via `resolveTaskColor`, light/dark through the `--task-*` variables); null id = "No category", neutral. Lengths use `src/utils/formatDuration.ts`.
