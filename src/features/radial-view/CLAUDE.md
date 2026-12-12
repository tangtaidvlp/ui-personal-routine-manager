# radial-view (Circle view, F016 / F019 / T004)

Rationale and design: `specs/.done.F016-radial-24h-view/` (`resources/*-elegant.png`), F019 and T004 under `specs/.done.*`.

## Chart (`RadialDayChart`, hand-written SVG 24h clock)
- Tasks are rounded arcs on a track; hour numbers outside. With a live clock: a now hand and a centre with time and current task.
- Labels sit on a ring around the clock with pastel leader lines under the hour numbers (bar, name, time · duration, Now/Done badge); below a 100px radius they list under the clock instead.
- F026: a task's category name follows its time in the label (`categories` prop, from `BoardProps`) and the spoken label.
- Clicking an arc or label calls the same `onRequestEditTask` as the timeline.
- Pure logic: `utils/radialGeometry.ts` (angles, arcs, lanes, `findNowAndNext`), `utils/radialLabels.ts` (ring layout), `utils/radialFormat.ts`.

## Day overview (F027)
- `RadialBoard` renders `DayCategoryBar` as a sibling card above the board (the parents stack the board in a column): a storage-style bar of planned time per category, with hours written inside wide segments, free time and a legend.
- Math in `utils/dayCategoryShare.ts` (planned time, not completed; unknown category = Uncategorised; scale = max(24 h, planned)). Colours as Analytics (`usePalette`).

## Drag (F019)
- `RadialBoard` is a drop-in for `EditingBoard` (`BoardProps`). Dragging an arc moves the task in 5-min steps; no resize.
- Same rules and messages as the Timeline via the shared `board/hooks/useTaskDrag.ts` + `board/utils/dragSession.ts` (see `features/board/CLAUDE.md`): Push mode with preview and 24:00 stop, Overlay swap/stop, 3-task limit, one `onPersistTaskChange` per drop.
- The chart only turns the pointer angle into minutes (no wrap past midnight unless `mayCrossMidnight`), draws every task at `positionOf(task)` and marks the blocked arc `data-blocked`.

## Day/night face (T004)
- The band between the centre disc (0.62 × radius) and the rim: night half on top (18:00–06:00, moon, "NIGHT"), day half on the bottom (sun, "DAY"), via `annulusPath`.
- Hour marks and numbers are tinted by half; 15-minute ticks show from radius 120; icons and labels from a 40px band.
- Colours are `--color-clock-*` tokens; rules in `RadialDayChart.module.css`; icons in `DayNightIcons.tsx`.

## View choice
- `BoardViewSwitch` (Timeline | Circle) in the page header. Stored per device in `localStorage["milos.boardView"]` (`vertical` | `radial`) via `src/lib/devicePreference.ts` + `src/hooks/useDevicePreference.ts`.
- Used by Today (incl. Reflection compare, `CompareBoards` `view` prop) and Default routine. Onboarding always shows the timeline (`DefaultRoutineEditor` `view` prop).
