# palette (task colours, F005)

Colour resolution and theming: `.claude/rules/styling.md`.

- `usePalette()` fetches `GET /api/v1/task-palette` once per session.
- A task's `color` (`RoutineTask` and `DailyTask`) is a backend palette id (e.g. `green`, follows the theme) or an exact `#RRGGBB`.
- Omit it on create and the server assigns the next round-robin palette colour; routines expose that as `nextColor`. A null colour on update keeps the stored one.
- `PaletteSwatches` (in `TaskEditModal`): the backend palette plus a Custom colour.
