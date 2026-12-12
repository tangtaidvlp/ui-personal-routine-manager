# task-category (F026)

Rationale: `specs/F026-task-category/`.

- Building block with no page. `CategorySection` is mounted on Personal Setting (`features/personal-target`); other features read categories through `hooks/useTaskCategories.ts`.
- API `/api/v1/users/{id}/task-categories` (`api/taskCategories.ts`): GET (by name), POST, PUT/DELETE `/{id}`. Body `{name, includes, purpose, color}` (`color` = palette id, null on create lets the server pick; the form uses `PaletteSwatches allowCustom={false}`, the list shows a colour dot); limits name 40, includes/purpose 300 (`types/taskCategory.ts`, mirror the backend). Errors show the backend `message`.
- `useTaskCategories`: `status` loading/ready/error (never a silent empty list); writes reload the list; only a failed write throws (a failed reload shows the error state), and a delete also clears the id from the undo history. When the load fails the task dialog shows "Couldn't load categories." + Retry and leaves the task's category as stored.
- Delete confirms with "Tasks in it become uncategorised". `utils/categoryName.ts` maps an id to a name for the board and radial labels.
- Tasks carry `categoryId: string | null`; the task dialog's "Category" pills are in `features/board`.
