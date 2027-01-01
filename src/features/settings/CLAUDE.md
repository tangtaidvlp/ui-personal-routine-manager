# settings (account settings F006, time zone F020)

Rationale: F006 and F020 under `specs/.done.*`.

## Store (`hooks/useUserSettings.ts`, module level)
- Loaded and reset by the session (`features/auth/CLAUDE.md`). `resetUserSettings()` sends a pending save while the session is still valid.
- Saved via `PATCH /api/v1/users/{id}/settings`. Theme saves at once. Board zoom (`useBoardZoom()`, one value shared by every board, 50% to 150%; the backend still accepts up to 300%, and a higher saved value shows as 150%) saves after 500 ms; a pending zoom is also sent on `pagehide` with `keepalive`.
- Changes made while settings load win over the loaded values.
- A failed save keeps the value and shows `SettingsSaveNotice` (rendered once in `App.tsx`). A failed load falls back quietly.
- Keys and defaults: `utils/settingsSchema.ts`, mirror of the backend registry. A new preference = add it here and in the backend; no DB change.

## Time zone (F020)
- `src/lib/timeZone.ts` (`deviceTimeZone`, `shouldSendTimeZone`) + `hooks/useTimeZoneSync.ts`.
- `syncTimeZone(userId)` (`PUT /api/v1/users/{id}/time-zone`) runs inside `startSession`, so the first Today load already uses the zone.
- `useTimeZoneSync` (in `useAuthSession`) re-sends on tab visible when the device zone changed. The last-sent value is cleared on sign-out and failed refresh. Errors are logged and ignored.
