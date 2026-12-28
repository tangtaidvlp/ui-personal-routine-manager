# board (building block, no page)

Timeline board, toolbar and task dialog, shared by Today, Default routine, Onboarding and the Circle view. Rationale: `specs/.done.003-onboarding-time-live-off/`, `specs/.done.T002-improvement-for-ux-at-timeline-change/`, F010, F011, F017, F019 under `specs/.done.*`.

## Imports
- The board never imports `undo`; pages pass `UndoRedoButtons` as `toolbarStart`.

## Live clock (F010)
- `liveClock` prop, default `true`; always real time (no Pause/Resume, no slider); `useBoardClock` refreshes when the tab turns visible.
- `liveClock={false}` (setup screens): no clock readout, now-line, current-task highlight or Now/Next footer; opens at 06:00, again on each Weekday/Weekend switch.
- With the live clock (Today) the board scrolls to now once per mount; ticks, zoom, saves and date changes never move the view. Zoom keeps the top time in place in both modes.
- Zoom is the one shared account setting `useBoardZoom()` (`features/settings/`).
- Footer Now/Next: `utils/nowAndNext.ts`.

## Optional props (contract in `types/board.ts`)
- `toolbarStart` (F018), `toolbarActions`, `toolbarMenuActions`, `showToolbar`, `clock`, `onResetDay`, `resetDisabled`, `scrollContainerRef`, `showCompletion`.
- `pushMode` + `onTogglePushMode` (F019): the page owns Push mode so it survives Timeline ↔ Circle; absent = the board keeps its own.
- `EditingBoard` ignores `label`; it always announces "Timeline board".

## Toolbar (`BoardToolbar`, `ToolbarMoreMenu`)
- `actions` always show. Zoom, Push mode, Reset day (only with `onResetDay`) and `menuActions` (setup boards: Copy Weekday to Weekend) fold into a "More" disclosure when the toolbar's own width is ≤ 850px (container query in `App.css`; measured from the full Today toolbar plus Undo/Redo).
- Those tools render in both places; CSS shows one. `showZoom={false}` hides zoom (Circle view); Push mode shows on both.
- The container query traps fixed elements: render notices outside the toolbar.
- `.ob-board-scroll` uses `isolation: isolate` so board layers stay under an open panel.

## Drag (T002; session and rules in `hooks/useTaskDrag.ts` + pure `utils/dragSession.ts`, shared with Circle)
- Touch: hold 100 ms (5 px tolerance) arms a drag. Mouse: arms after moving 5 px (`.is-dragging`). Tap opens the task. A swipe scrolls (`touch-action: pan-y`); a non-passive `touchmove` stops page scroll while armed.
- A drop shows at once (`pending`) and locks the board (`aria-busy`, inert toolbar, three-dot "Saving…") until `onPersistTaskChange` settles. Failure reverts and shows the 4xx `ApiError` message, else "Something went wrong…".
- Overlapping blocks share the width in lanes (`utils/taskLanes.ts`). The dragged task leaves the lanes and floats full width until the drop; red start/end marks and the duration show in the time column.
- A 4th task at the same minute is refused (`utils/overlapCap.ts`, `data-blocked`).

## Push mode (was "Gap clear"; `utils/dragPreview.ts`)
- Moving or resizing pushes other tasks, with a live preview. It never swaps (F017). A `BoardNotice` shows when turned on.
- Downward push never passes the day end: gaps close from the bottom up, overlapping tasks move as one block (`packDown`), then "No space left to push".
- Tasks after the dragged one follow it both ways; a shorter resize brings them up too (B015).
- Pushing tasks above on an upward drag is behind `PUSH_UP_ENABLED` (`src/config/featureFlags.ts`, off). With it off, an Overlay-off task stops at the end of the task above.
- Push mode pushes every task, Overlay on or off.

## Overlay (F017)
- Normal mode, `overlay === false` (default for new tasks): never pushes. A move swaps with each task passed by half, else stops at the near edge of a newly touched task (back to its original slot if that still overlaps). A resize stops at the next task's start.
- The dragged Overlay-off task is drawn at the pointer; the saved slot is the preview map's.
- `overlay: true` keeps the T002 rules (side by side). Reality tasks have no field and keep T002 rules.
- F026: tasks carry `categoryId` (null = uncategorised). `BoardProps.categories` (RadialBoard too) names it: small text after the time on the card. `TaskEditModal` takes `categories` and shows a "Category" radio group of pills (3-column grid, "No category" first, each tinted with its palette colour via `resolveTaskColor`) only when given; Reality passes none.
- Drag and done-toggle saves don't send `overlay` (the backend keeps it when absent).

## Overnight tasks (F011)
- A task may cross midnight (start + `durationMinutes` > 1440); `endTime` may be earlier than `startTime` (22:00 + 480 → "06:00"). Ending exactly at 24:00 is not overnight.
- Drawn as two blocks `data-part="main"` and `data-part="wrap"` (`utils/taskSegments.ts`): both carry the full label and drag handlers; done check and delete sit on `main`; drags capture the pointer on `main`.
- `OVERNIGHT_TASKS_ENABLED` (off): drag, resize, Push mode, Circle and `TaskEditModal` keep a task within 24:00 unless it already crosses midnight (`utils/overnight.ts` → `mayCrossMidnight`).

## BoardNotice
- Bottom-of-screen message (`.ui-notice`), auto-hides after 5 s. Drag messages show there too (B016 removed the centre placement).

## TaskEditModal
- Duration as Hours + Minutes, saved as `durationMinutes` 1–1440 (`utils/duration.ts`).
- `showColor` (default `true`, every page uses it) shows `PaletteSwatches`; no colour picked = the server assigns the next one.
- `showOverlay` (default `true`; Today passes `false` for the Reality dialog): an Overlay switch (`role="switch"`) saved as `overlay` on create and edit.

## Day overview (F027)
- `components/DayCategoryBar.tsx`: storage-style bar of planned time per category (hours inside wide segments, free time) + legend. No card or title.
- Both boards (`EditingBoard`, `RadialBoard`) render it as a sibling above the board, since every parent stacks the board in a column.
- Math in `utils/dayCategoryShare.ts`: planned time, not done; unknown category = Uncategorised; scale = max(24 h, planned). Colours as Analytics (`usePalette`).

## To-do blocks (F030)
- `dropDraft` (Timeline only): while set, the track accepts a native drag of type `TASK_DRAFT_DRAG_TYPE`, showing a ghost; start = `utils/dropStart.ts` (5-minute snap, ends by 24:00). Ignored while a save is pending.
- A task with `todoId` shows a checklist mark; `TaskEditModal` links to `/todos?open=<id>`.
