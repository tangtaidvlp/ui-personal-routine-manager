# undo (building block, F018)

Rationale: `specs/.done.F018-undo-action/`.

## Imports
- May import `features/board`. Never imports `daily`, `default-routine` or pages. The board never imports undo; pages pass `useUndoRedo` controls as the board's `history` prop.

## Scope
- Undo/Redo for the plan on Today (off while reflection mode is on, Compare included) and the Weekday/Weekend routines (Default routine page and onboarding).
- `change()` in `useDailyPlan` / `useDefaultRoutines` counts saves in flight (Undo/Redo disabled meanwhile) and ends with a recorded reload: `recordUndoStep(key, routineShownBefore, reloaded, label?)` keeps only the tasks that changed (before/after).
- Recorded: dialog save, drag (Timeline, Circle, Push mode), delete, done check, Clean up, Reset day, Copy Weekday to Weekend, Buddy (label `BUDDY_CHANGES_LABEL`: one reply = one step; no change = no step).
- F026: `TaskSnapshot.categoryId` (`string | null`) is diffed and sent in every task-changes request, so undo restores a category (null clears it).
- Deleting a category sets that `categoryId` to null in every stored step (`clearCategoryInUndoHistory`), so undo never sends an unknown id.
- Undoing a Buddy step (not redo) sends the `BUDDY_UNDONE` app event (F025).
- Not recorded: first loads, the reload after an undo/redo, a day with no saved plan (`submitTask` shows the `ensureDailyRoutine` copy first, so only the new task is a step).

## History
- Module store in `hooks/useUndoRedo.ts`: 10 steps per routine, keys `<userId>:daily:<date>` / `<userId>:default:<tab>`, memory only.
- `clearUndoHistory()` on sign-out and when the 401 refresh fails.
- A step is sent as one atomic request (`applyDailyTaskChanges` / `applyDefaultTaskChanges`); restored tasks get new ids, remapped in the history; then reload. A failure keeps the step and shows "Couldn't undo: …".

## UI
- Shortcuts (`useUndoShortcuts`, `utils/undoShortcut.ts`): Cmd/Ctrl+Z, Cmd/Ctrl+Shift+Z, Cmd/Ctrl+Y; ignored in text fields and while an `aria-modal` dialog is open.
- Undo/Redo buttons belong to the board's tools box and "More" (`board/components/toolControls.tsx`). `UndoNotices` render outside the toolbar (its container query traps fixed elements).
- F030: `TaskSnapshot.todoId` is not diffed; it is sent only on `create[]`, so the server relinks the to-do.
