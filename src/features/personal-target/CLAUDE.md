# personal-target (F013 goals, F014 tone)

F026: the page is now "Personal Setting" (route `/personal-setting`, nav label); the folder keeps its name. It also mounts `task-category/CategorySection`.

Rationale: `specs/.done.F013-personal-goals/`, F014 under `specs/.done.*`.

## Goals
- `PersonalTargetPage` lists up to 3 goals ("Your goals" card: loading, error + Retry, empty, list).
- Inline `GoalForm`: Goal ≤ 150, "How should Buddy help?" ≤ 500, with counts; one form open at a time. Delete via `ConfirmDialog`.
- `utils/goalRules.ts` mirrors the backend `GoalRules` (same messages). `api/goals.ts`: `GET/POST /api/v1/users/{id}/goals`, `PUT/DELETE …/{goalId}`.

## Buddy reviews goals on save (US5)
- `createGoal`/`updateGoal` return `GoalSaveResult` (`utils/goalPayload.ts`): the saved goal, or Buddy's `review` (reason + suggestion).
- `GoalForm` shows "Checking…", then a refusal box with "Use suggestion" (fills the form, no save). A 503 shows inline.

## Buddy goal proposals
- A proposal in a Buddy reply renders `GoalProposalCard` under it: Confirm → `createGoal`/`updateGoal`, Dismiss, `role="status"` outcome.
- A refusal is final; 4xx is final except 429; 503, 429 and network errors stay retryable.

## Buddy and the page (US4, F022)
- No chat on the page: it calls `useBuddyPage({ kind: 'PERSONAL_TARGET' })` and reloads the list on a `GOALS` change.

## Buddy tone (F014)
- Second card: `BuddyTonePicker`, native radio cards from `utils/buddyTones.ts`; Balanced = default.
- The tone is the account setting `buddyTone` (`settingsSchema.ts` → `normalizeBuddyTone`), but the page reads/saves it directly with `fetchUserSettings`/`saveUserSettings`, not the settings store: a failed save rolls back with an error, because Buddy reads the tone from the server.
- `BuddyNoticedSection` moved to the Analytics page (F025).
