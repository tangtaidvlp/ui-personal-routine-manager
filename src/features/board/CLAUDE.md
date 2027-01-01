# board (building block, no page)

Timeline board, toolbar and task dialog, shared by Today, Default routine, Onboarding and the Circle view. Rationale: `specs/.done.003-onboarding-time-live-off/`, `specs/.done.T002-improvement-for-ux-at-timeline-change/`, F010, F011, F017, F019 under `specs/.done.*`.

## Imports
- The board never imports `undo`; pages pass their undo controls as the `history` prop (`BoardHistory` in `types/board.ts`).

## Live clock (F010)
- `liveClock` prop, default `true`; always real time (no Pause/Resume, no slider); `useBoardClock` refreshes when the tab turns visible.
- `liveClock={false}` (setup screens): no now-line or current-task highlight; opens at 06:00.
- With the live clock (Today) the board scrolls to now once per mount; ticks, zoom, saves and date changes never move the view. Zoom keeps the top time in place in both modes.
- Zoom is the one shared account setting `useBoardZoom()` (`features/settings/`).

## Optional props (contract in `types/board.ts`)
- `toolbarStart`, `toolbarActions`, `toolbarMenuActions`, `history`, `onAddTask`, `showToolbar`, `clock`, `onResetDay`, `resetDisabled`, `scrollContainerRef`, `showCompletion`, `beside` (a page panel left of the timeline or circle, under the tools row).
- `pushMode` + `onTogglePushMode` (F019): the page owns Push mode so it survives Timeline ↔ Circle; absent = the board keeps its own.
- `EditingBoard` ignores `label`; it always announces "Timeline board".

## Timeline look (F034; rules §8)
- An hour is 144px on web, 128px on phones, at 100% zoom (F046); the scroll bar is hidden. Column widths are variables on `.track` (`EditingBoard.module.css`).
- `components/TaskBlock.tsx` draws one part of a task: name and time only (no delete button, category or to-do mark; those are in `TaskEditModal`). Deleting is only in the dialog.
- `data-state`: `coming` (15% tint, 22% in dark theme, and left bar of the task's accent, text in `--color-task-ink` (black; the normal light text in dark theme), empty rounded box), `now` (solid `--task-solid`, its own colour, "… left"; F046), `done` (faded 6% tint, 9% in dark theme, and bar, grey text, green `--color-success` box whatever the task's colour).
- `utils/draftTask.ts`: the blank task behind "Add a task" (Today, Default routine). Minutes to `HH:mm`: `formatTime` (`utils/dragSession.ts`, wraps) or `formatClock` (`utils/clockText.ts`, keeps `24:00`).
- `utils/taskCard.ts`: two rows from 58px, small text under 24px; phone one-row cards show the length instead of the range.
- The card's text is a real button, so Enter/Space opens the task; pointer taps still go through the press logic.
- The hour label within 15px of "now" is hidden; the now line runs over the tasks and takes no clicks (F046).

## Pinch (F034)
- Two fingers on the timeline change `useBoardZoom` in its usual steps, keeping the time between them in place (`hooks/useTimelinePinch.ts`, `utils/pinchZoom.ts`). It cancels a press or drag.
- Touch events, not pointer events: only a non-passive `touchmove` stops the browser scrolling under the second finger. `.ob-board-scroll` has `touch-action: pan-x pan-y`, so the page doesn't pinch-zoom over the timeline (it does elsewhere).

## Tools row (F033: `BoardToolbar`, `ToolsMenu`, `toolControls`)
- One row: `start` at the left (Today: To-do at the left, Timeline/Circle beside the box; phones: Timeline/Circle at the left), `actions` (Reflection) beside one bordered box at the right: Undo, Redo | zoom | Push mode | "More". No clock, "Add task" or Reset day button.
- Above the timeline on wide screens, under it on phones (≤ 760px), where the box holds only Push mode and "More".
- "More": Add a task (`onAddTask`), page items (`toolbarMenuActions`: plain buttons), Reset day (only with `onResetDay`). Wide: `MenuButton`; phones: `PhoneCard` that also holds Undo, Redo and zoom (zoom keeps it open).
- Narrow wide-screen row (container query `board-toolbar`; each step comes earlier with `start`, and earlier still with `actions`): the Timeline/Circle labels hide first, then the Push label, then Undo/Redo and zoom move into "More" (same widths in both module files); under 300px the box wraps below.
- `showZoom={false}` hides zoom (Circle view).
- The container query traps fixed elements: render notices outside the toolbar.
- `.ob-board-scroll` uses `isolation: isolate` so board layers stay under an open menu.

## Drag (T002; session and rules in `hooks/useTaskDrag.ts` + pure `utils/dragSession.ts`, shared with Circle)
- Touch: hold 100 ms (5 px tolerance) arms a drag. Mouse: arms after moving 5 px (`.is-dragging`). Tap opens the task. A swipe scrolls (`touch-action: pan-y`); a non-passive `touchmove` stops page scroll while armed.
- A drop shows at once (`pending`) and locks the board (`aria-busy`, inert toolbar, three-dot "Saving…") until `onPersistTaskChange` settles. Failure reverts and shows the 4xx `ApiError` message, else "Something went wrong…".
- Overlapping blocks share the width in lanes (`utils/taskLanes.ts`). The dragged task leaves the lanes and floats full width until the drop; orange start/end marks and the duration show in the hour label column.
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
- F026: tasks carry `categoryId` (null = no category). `BoardProps.categories` feeds the day overview and the Circle view; the timeline card shows no category (F034). `TaskEditModal` takes `categories` and shows a "Category" radio group of wrapping pills ("No category" last, each outlined in its palette colour via `resolveTaskColor`) only when given; Reality passes none.
- Drag and done-toggle saves don't send `overlay` (the backend keeps it when absent).

## Overnight tasks (F011)
- A task may cross midnight (start + `durationMinutes` > 1440); `endTime` may be earlier than `startTime` (22:00 + 480 → "06:00"). Ending exactly at 24:00 is not overnight.
- Drawn as two blocks `data-part="main"` and `data-part="wrap"` (`utils/taskSegments.ts`): both carry the full label and drag handlers; the done box sits on `main`; drags capture the pointer on `main`.
- `OVERNIGHT_TASKS_ENABLED` (off): drag, resize, Push mode, Circle and `TaskEditModal` keep a task within 24:00 unless it already crosses midnight (`utils/overnight.ts` → `mayCrossMidnight`).

## BoardNotice
- Bottom-of-screen message (`.ui-notice`), auto-hides after 5 s. Drag messages show there too (B016 removed the centre placement).

## TaskEditModal (F035; rules §12, `specs/.done.F035-task-form/`)
- A `FormDialog`: name, `TimeField` Starts/Ends, `LengthPicker` (15m 30m 45m 1h + Custom; also in the to-do dialog, where `onClear` makes it optional), `CategoryPills`, `PaletteSwatches`, "Can overlap other tasks" `Switch`. Mounted per opening; state starts from `draftTask`.
- `TimeField` (F046): on touch devices (`pointer: coarse`) an invisible `type="time"` input over our 24-hour text opens the system picker (00:00 as an end = 24:00); elsewhere `TimePopupField` floats an hour and a minute column over the form (`@floating-ui/react-dom`, fixed, inside the `<dialog>`: a popup in `<body>` would be under it). `data-dialog-popup` makes `ModalDialog` ignore the click that closes it. Changing Starts keeps the length; Ends offers `24:00` and nothing at or before the start (a task that may cross midnight reads that as next day). Saved as `durationMinutes`.
- No notes field: `draftTask.description` is sent back unchanged.
- `tasks` (the edited board's) feed `utils/taskClash.ts` → `findClash`: a clash pales Save and explains. Skipped with the switch on, for Reality (`showOverlay={false}`) and when start, length and switch are unchanged. The server still enforces the 3-task limit.
- No colour picked = the server assigns the next one.

## Day overview (F027)
- `components/DayCategoryBar.tsx`: 18px bar of planned time per category (every part shows its length, free time last) + legend (2 columns on phones), then a divider. No card or title.
- Both boards (`EditingBoard`, `RadialBoard`) render it as a sibling above the board, since every parent stacks the board in a column; the phone Circle puts it inside its scroll (F046).
- Math in `utils/dayCategoryShare.ts`: planned time, not done; unknown category = No category; scale = max(24 h, planned). Colours as Analytics (`usePalette`).

## To-do blocks (F030)
- `dropDraft` (Timeline only): while set, the track accepts a native drag of type `TASK_DRAFT_DRAG_TYPE`, showing a ghost; start = `utils/dropStart.ts` (5-minute snap, ends by 24:00). Ignored while a save is pending.
- A task with `todoId`: `TaskEditModal` links to `/todos?open=<id>` (no mark on the card).
- F045 setup screens: `firstTaskCard` puts "Add your first task" at 07:00 while the routine has no tasks; `isToolbarDimmed` makes the tools row inert and dimmed. The Circle ignores both.
