# todo (F030)

Rationale: `specs/F030-todo-list/`. Page `/todos` (nav "To-do"); `?open=<id>` opens that to-do's dialog.
- `utils/todoViews.ts`: views (FR-007), search, category filter, sort. `utils/todoRules.ts` mirrors the backend messages. `api/todos.ts`: every endpoint of `contracts/todos-api.md`.
- `hooks/useTodos.ts`: open to-dos and writes, usable outside the page; a 404 on a write reloads and throws `TODO_GONE`. `hooks/useDoneTodos.ts`: paged Done list.
- `TodoEditDialog` and `ScheduleDialog` use `FormDialog`.
- PUT replaces every field, so `TodoEditDialog` sends them all. To-do text renders as plain text only.
- `ScheduleDialog` (page and panel) schedules without dragging and offers Unschedule. `TodoPanel` is the Today page's list; rows drag onto the Timeline.
- `TodoDeletionCard` confirms Buddy's proposed deletions.
