# daily (Today page)

Rationale: F010, F012 under `specs/.done.*`.

- Header (F033): date (click to pick), arrows, "Today" only on another day. Timeline/Circle is in the tools row, so an unplanned day has none. Phones: date and arrows only, with a floating "Back to today" above the tools row. No routine name.
- "Add a task" is in the tools row's "More" menu (`onAddTask`).
- `ensureDailyRoutine` lazily creates a date's routine on first access, cloned from the user's default routine.
- Follows local midnight (F020): `useSelectedDate` re-reads today at the next midnight and on tab visible; `followToday` moves the selection only if it was on the old today.
- `DailyTask` adds `completed: boolean | null` (null = untouched, shown done once ended; `utils/taskDone.ts`) to the routine task shape.

## Reset day (F012, `specs/.done.F012-make-reset-day-reset-to-default-routine/`)
- Today only: `ConfirmDialog`, then `resetDailyRoutine` (server replaces the plan with a fresh copy of the daily routine, on every day of the week) and `afterPlanChange`.
- Disabled on past dates; not offered while the single board shows Reality; in Compare it acts on the plan.
- F030: `TodoPanel` (`features/todo`) is passed to the board as `beside`: it sits under the tools row, left of the timeline or circle; the "To-do" button at the left of the tools row opens and closes it (solid blue inside its box while open; remembered per device; wide screens only, phones use the To-do list tab). Neither shows while reflecting, on a past day or on an unplanned day. Its schedule, unschedule, finish and reopen run through `useDailyPlan().change`; `revision` rises each time a plan is shown and reloads the panel.
