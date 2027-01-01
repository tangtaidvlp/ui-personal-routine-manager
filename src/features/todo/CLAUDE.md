# todo (F030)

Rationale: `specs/F030-todo-list/`, look: `specs/.done.F037-todo/`. Page `/todos` (nav "To-do List"); `?open=<id>` opens that to-do's dialog, or unfolds Done when it is finished.
- `utils/todoViews.ts`: views (FR-007), search, category filter, sort (default `priority`: high first, then date, then newest), due and day texts. `utils/priority.ts`: names and the flag's cycle. `utils/todoRules.ts` mirrors the backend messages. `api/todos.ts`: every endpoint of `contracts/todos-api.md`.
- `hooks/useTodos.ts`: open to-dos and writes, usable outside the page; a 404 on a write reloads and throws `TODO_GONE`. `hooks/useDoneTodos.ts`: paged Done list.
- Page: "Filter" (header) opens `TodoToolbar`; `DoneTodos` is a "Done" heading with its total under it; it loads with the page and folds its rows, which are read-only (no reopen, edit or delete); on phones the add field is at the bottom. Blocks are coloured by priority only. From 1200px its content is half the page panel wide, at least 480px (F046).
- `TodoList` is the one list of open to-dos for the page and Today's panel: rows, menu, dialogs, errors and focus. Change a row there (`TodoRow`), never in the page or the panel; `DoneRow` is the one finished row. Narrow widths adapt through the `todo-list` container.
- A row has no tick: its title opens `TodoEditDialog`; "…" (`TodoRowMenu`) holds `TodoActions` ("Mark as done" finishes it) in a `MenuButton`, or on phones in `TodoOptionsCard`, which the page renders (a modal inside a row that moves would close).
- `TodoEditDialog` and `ScheduleDialog` use `FormDialog`. PUT replaces every field, so both a save and a priority change (`toTodoRequest`) send them all. To-do text renders as plain text only.
- `ScheduleDialog` (page and panel) schedules without dragging and offers Unschedule.
- `TodoPanel` is the Today page's list (wide screens), passed to the board as `beside`; "Manage" beside its title opens `/todos`. The same add field and `TodoList` as the page; its writes run through the plan's `change`. What was finished stays, crossed out with "Undo", until the panel closes. Rows drag onto the Timeline. Open to-do names use `--color-task-ink`, also on the page.
- `TodoDeletionCard` confirms Buddy's proposed deletions.
