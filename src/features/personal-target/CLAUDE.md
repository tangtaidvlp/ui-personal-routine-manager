# personal-target (F013 goals, F014 tone)

F026: the page is now "Personal Setting" (route `/personal-setting`, nav label); the folder keeps its name. It also mounts `task-category/CategorySection`.

Rationale: `specs/.done.F013-personal-goals/`, F014 under `specs/.done.*`.

## Page
- Three plain `PageSection`s, no cards: "Your goals", "Categories" (`task-category`), "How Buddy talks".

## Goals
- `PersonalTargetPage` lists up to 3 goals as rows; the whole row is the button "Change goal: …". Add is in the section head and goes at the limit, with a line saying why.
- `GoalForm` is an `EditDialog` (Delete asks first): Goal ≤ 150, "How should Buddy help?" ≤ 500; characters left show from 90% of each limit.
- `utils/goalRules.ts` mirrors the backend `GoalRules` (same messages). `api/goals.ts`: `GET/POST /api/v1/users/{id}/goals`, `PUT/DELETE …/{goalId}`.

## Buddy reviews goals on save (US5)
- `createGoal`/`updateGoal` return `GoalSaveResult` (`utils/goalPayload.ts`): the saved goal, or Buddy's `review` (reason + suggestion).
- `GoalForm` shows "Checking…", then a refusal box with "Use suggestion" (fills the form, no save). A 503 shows in the dialog.

## Buddy goal proposals
- A proposal in a Buddy reply renders `GoalProposalCard` under it: Confirm → `createGoal`/`updateGoal`, Dismiss, `role="status"` outcome.
- A refusal is final; 4xx is final except 429; 503, 429 and network errors stay retryable.

## Buddy and the page (US4, F022)
- No chat on the page: it calls `useBuddyPage({ kind: 'PERSONAL_TARGET' })` and reloads the list on a `GOALS` change.

## Buddy tone (F014)
- `BuddyTonePicker`: native radio cards from `utils/buddyTones.ts` (3 per row, 1 on phones) and a sample Buddy message in the picked tone, under the grid on web and under the picked card on phones (CSS `order`). Balanced = default.
- The tone is the account setting `buddyTone` (`settingsSchema.ts` → `normalizeBuddyTone`), but the page reads/saves it directly with `fetchUserSettings`/`saveUserSettings`, not the settings store: a failed save rolls back with an error, because Buddy reads the tone from the server.
- `BuddyNoticedSection` moved to the Analytics page (F025).
