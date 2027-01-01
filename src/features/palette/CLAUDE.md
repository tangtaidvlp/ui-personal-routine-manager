# palette (task colours, F005)

Colour resolution and theming: `.claude/rules/styling.md`.

- `usePalette()` fetches `GET /api/v1/task-palette` once per session: accents come from the backend. A new or recoloured entry also needs its solid fill `--color-category-picked-<id>` in `tokens.css` (white on it at 4.5:1), and the tokens that repeat an accent (priorities, success) updated.
- A task's `color` (`RoutineTask` and `DailyTask`) is a backend palette id (e.g. `green`, follows the theme) or an exact `#RRGGBB`.
- Omit it on create and the server assigns the next round-robin palette colour; routines expose that as `nextColor`. A null colour on update keeps the stored one.
- `PaletteSwatches` (task dialog, category form): one row of dots, the backend palette plus "+" for a custom colour (native colour input). `needsInkTick` (`utils/taskColor.ts`) picks the tick colour here.
