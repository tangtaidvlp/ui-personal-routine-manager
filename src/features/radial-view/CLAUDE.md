# radial-view (Circle view, F016 / F019 / T004)

Rationale: `specs/.done.F016-radial-24h-view/`, F019 and T004 under `specs/.done.*`; current look: `specs/.done.F039-circle/`.

## Chart (`RadialDayChart`, hand-written SVG 24h clock)
- 06:00 is at the top (12 right, 18 bottom, 00 left): `TOP_OF_CLOCK_MINUTES` in `radialGeometry.ts`; all other angles are screen angles from the top.
- `RadialDayChart` lays out; `ClockFace` (+ `ClockHand`), `ClockArcs` (click, drag), `ClockMiddle` and `TaskLabels` draw, each with its own module.
- Tasks are rounded arcs on a track; hour numbers outside. The current task's arc, label and middle pill are solid in its own colour (`--task-solid`, F046). With a live clock: a now hand and a centre with time, task and the time left ("22m left"), or "Free time" and the next task. Without a clock (Default routine, other days): only "N daily tasks".
- Labels (name, Done pill, `formatInterval` · category) sit on a ring around the clock with leader lines in the task's colour. Below a 100px radius, or when a side has too many (`fitsRange`), they list under the clock: clock and list scroll together, on phones with the usage bar too (F046).
- Label names are the task colour with OKLCH lightness capped (light) or floored (dark), so custom colours reach 4.5:1.
- F026: the category name comes from the `categories` prop (from `BoardProps`), in the label and the spoken label.
- Clicking an arc or label calls the same `onRequestEditTask` as the timeline.
- Pure logic: `utils/radialGeometry.ts` (angles, arcs, lanes, `findNowAndNext`), `utils/radialLabels.ts` (ring layout). Lengths: `src/utils/formatDuration.ts`.

## Drag (F019)
- `RadialBoard` is a drop-in for `EditingBoard` (`BoardProps`). Dragging an arc moves the task in 5-min steps; no resize.
- Same rules and messages as the Timeline via the shared `board/hooks/useTaskDrag.ts` + `board/utils/dragSession.ts` (see `features/board/CLAUDE.md`): Push mode with preview and 24:00 stop, Overlay swap/stop, 3-task limit, one `onPersistTaskChange` per drop.
- The chart only turns the pointer angle into minutes (no wrap past midnight unless `mayCrossMidnight`), draws every task at `positionOf(task)` and marks the blocked arc `data-blocked`.

## Day/night face (T004, F039)
- The band between the centre disc (0.62 × radius) and the rim: night half left (18:00–06:00, moon, "NIGHT"), day half right (sun, "DAY"), via `annulusPath`.
- Hour marks and numbers are tinted by half; 15-minute ticks show from radius 120; icons and labels from a 40px band.
- Colours are `--color-clock-*` tokens; icons in `DayNightIcons.tsx`. e2e finds the arcs and middle by `data-radial-arc` / `data-radial-middle`.

## View choice
- `BoardViewSwitch` (Timeline | Circle) in the tools row, beside the tools box (F046; on phones at the left), the picked view like every switch (pale orange), the other icon in `--color-secondary-text`; icons only, named by `aria-label` and a tip. Stored per device in `localStorage["milos.boardView"]` (`vertical` | `radial`) via `src/lib/devicePreference.ts` + `src/hooks/useDevicePreference.ts`.
- Used by Today (incl. Reflection compare, `CompareBoards` `view` prop) and Default routine. Onboarding always shows the timeline (`DefaultRoutineEditor` `view` prop).
