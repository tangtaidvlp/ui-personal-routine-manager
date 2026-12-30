# reflection (F007, F024 gating)

Rationale: `specs/.done.F007-reflection/` (API contract `contracts/reflection-api.md`, mirrored by `types/reflection.ts`).

## App switch (F024, `features/app-config/`)
- `useAppConfig()` returns `{ reflectionEnabled, aheadPlanDays }` (aheadPlanDays null while loading and on error; F028) from `GET /api/v1/app-config`: one shared request per app load (module cache; `resetAppConfig()` for tests); false while loading and on error.
- While false, `DailyRoutinePage` hides the Reflection switch and `useReflectionMode(…, enabled)` never turns on.

## Mode
- `ReflectionToggle` (`aria-pressed`) sits in the board toolbar; no Plan/Reality tabs. Mode = `reflectionOn && !isFutureDate(date)`.
- Kept across date changes. Future days disable the toggle and show a hint under the date row.
- Entering via the toggle creates the reflection (`ensureReflection` copies the plan once). Changing date while on only reads (`fetchReflection`) and offers "Reflect on this day"; until then the plan is view-only. No silent writes.

## Layout (`useMediaQuery('(min-width: 1280px)')`, page `data-layout="single|compare"`)
- ≥ 1280px: `CompareBoards` shows Plan | Reality side by side, both editable ("Add to plan" / "Add to reality"). One `BoardToolbar` drives both with a shared `useBoardClock`; scroll synced by `useSyncedScroll`; zoom is the shared account setting. Push mode and Reset day act on the plan only.
- < 1280px: one board shows Reality; tapping a task opens `ReflectionTaskPopup` (status, plan vs real, Edit).
- Page handlers take a target (`'plan' | 'reality'`); the task modal remembers it. Plan edits while reflecting also refresh the reflection.
- Reality boards pass `showCompletion={false}` (no done checks).

## Summary and note
- `ReflectionSummaryStrip`: one line of totals and chips, with a collapsed task-by-task list, above the board(s).
- `ReflectionNote` (Buddy's note, get/refresh) is in the Reflection intro (`.rf-intro`) of `DailyRoutinePage`, under the strip (F022). Its request sends `?localTime=` (F015).

## Styling
- `data-reflection="on"`, a "Reality" badge, a dashed outline on the Reality board; each component has its own module.
