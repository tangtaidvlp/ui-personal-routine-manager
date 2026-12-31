# default-routine (daily routine editor, shared with onboarding)

Rationale: `../specs/F045-remake-onboarding/`.

- `components/DefaultRoutineEditor.tsx` + `hooks/useDefaultRoutine.ts` edit the one daily routine (load/save errors, task modal). Onboarding reuses them, with the API and types.
- The UI never names or asks for another routine type: `fetchDefaultRoutine(userId)` and `applyDefaultTaskChanges` send no `type` (the server defaults to `DAILY`). A Buddy change reloads the routine only for `routineType: 'DAILY'`.
- Load/save failures show an error banner instead of an empty board.
- The editor tells Buddy the routine (`useBuddyPage`).
- No Reset day and no "Mark as done" circles here: it is a template.
- Board title "Daily routine". The caller passes `header`, `aside` and `toolbarStart` as nodes.
- `pages/DefaultRoutinePage.tsx` is laid out like Today (Timeline/Circle in the header on wide screens, in the tools row on phones), shows "Every new day starts as a copy of this" above the usage bar, and has no chat of its own (Buddy is the shell panel) and no finish step.
