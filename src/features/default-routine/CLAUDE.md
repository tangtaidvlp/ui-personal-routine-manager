# default-routine (Weekday/Weekend editor, shared with onboarding)

- `components/DefaultRoutineEditor.tsx` + `hooks/useDefaultRoutines.ts` hold the Weekday/Weekend editing (load/save errors, task modal). Onboarding reuses them, with the API and types.
- The tabs are two separate routines: `fetchDefaultRoutine(userId, 'DAILY' | 'WEEKEND')` (`api/defaultRoutine.ts`); the server creates an empty weekend routine on first request. `routineTypeForTab` lives in `utils/`.
- Load/save failures show an error banner instead of an empty board.
- The editor tells Buddy the active tab's routine (`useBuddyPage`).
- No Reset day here. "Copy Weekday to Weekend" (in the "More" menu, with "Add a task"): confirm, then `copyWeekdayToWeekend` and reload the Weekend tab.
- The editor shows one explaining line (plus the empty hint) above the usage bar. It gives its parent the Weekday/Weekend switch: `renderHeader(switcher)`, and `renderToolbarStart(switcher)` for the left of the tools row.
- `pages/DefaultRoutinePage.tsx` is laid out like Today (wide: Timeline/Circle in the header, Weekday/Weekend in the tools row; phones the other way round) and has no chat of its own (Buddy is the shell panel) and no finish step.
