# task-category (F026)

Rationale: `specs/.done.F026-task-category/`.

- Building block, no page: `CategorySection` sits on Personal Setting (a button per category, solid `--task-solid` with bold white text (F046), then Add; each opens an `EditDialog`); other features read categories only through `hooks/useTaskCategories.ts`.
- Limits in `types/taskCategory.ts` mirror the backend (`TaskCategoryService`): change both.
- `useTaskCategories`: only a failed write throws; a failed reload shows the error state. Delete also clears the id from the undo history (else undo gets 400 "Unknown category").
- Pass categories to the task dialog only when `status === 'ready'`: an empty list would offer just "No category" and a save would clear the task's category. On error the dialog shows Retry and keeps the stored category.
- `components/CategoryPills.tsx`: the "Category" radio group used by the task and to-do dialogs: round pills as wide as their name, wrapping, "No category" last, names in full. Surface background with border and text in the category's colour; picked = filled with `--task-solid` (rules §2).
