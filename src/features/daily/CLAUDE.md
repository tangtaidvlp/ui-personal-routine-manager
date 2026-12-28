# daily (Today page)

Rationale: F010, F012 under `specs/.done.*`.

- "+ Add task" sits in the board toolbar (`toolbarActions`); the footer shows Now/Next.
- `ensureDailyRoutine` lazily creates a date's routine on first access, cloned from the user's default routine.
- Follows local midnight (F020): `useSelectedDate` re-reads today at the next midnight and on tab visible; `followToday` moves the selection only if it was on the old today.
- `DailyTask` adds `completed: boolean | null` (null = untouched, shown done once ended; `utils/taskDone.ts`) to the routine task shape.

## Reset day (F012, `specs/.done.F012-make-reset-day-reset-to-default-routine/`)
- Today only: `ConfirmDialog`, then `resetDailyRoutine` (server replaces the plan with a fresh copy of the default routine; weekend days use the Weekend routine if it has tasks) and `afterPlanChange`.
- Disabled on past dates; not offered while the single board shows Reality; in Compare it acts on the plan.
- F030: `TodoPanel` (`features/todo`) sits beside the board; the To-dos button after Today in `DateNav` opens and closes it (remembered per device). Neither shows while reflecting, on a past day or on an unplanned day. Its schedule, unschedule and tick run through `useDailyPlan().change`; `revision` rises each time a plan is shown and reloads the panel.
