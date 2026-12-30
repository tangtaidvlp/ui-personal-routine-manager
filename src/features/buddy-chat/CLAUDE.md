# buddy-chat (building block, the one Buddy chat)

Rationale: `specs/F022-unified-buddy-chat/` (API contract `contracts/buddy-chat-api.md`), `specs/F023-morning-check-in/`, F004 and F015 under `specs/.done.*`.

## Imports
- `BuddyChat` never imports `personal-target`. The panel passes `renderProposal={goalProposalRenderer(onSaved)}` from `personal-target/components/renderGoalProposal.tsx`.

## Panel (F022)
- `BuddyPanel` is rendered by `AppShell` on every shell page: `<aside id="buddy-panel" aria-label="Buddy">`. Right column > 760px; below, full screen with `main` and the tab bar `inert`. The control that opens it belongs to the shell (`launcherRef`). Open state: `components/layout/CLAUDE.md`.
- `BuddyChat` mounts on the first open and stays mounted: thread, unsent text and scroll survive close and navigation.
- Escape or "Close Buddy" returns focus to that control.

## Sending
- `BuddyChat` (`userId`, `greeting`, `renderProposal`) sends with `sendBuddyMessage(userId, message, currentBuddyPage())`, then `publishBuddyChanges(reply.changes)`.
- Every Buddy call sends the device time `localTime` "HH:mm" (`src/lib/localTime.ts` → `currentLocalTime()`) so Buddy matches morning/midday/evening (F015).
- `utils/buddyReply.ts` parses `BuddyReply = { reply, goalProposal, changes, todoDeletion }`; a malformed proposal or change is dropped. Proposals aren't stored: after a reload only the reply text remains.

## Page in view and changes
- A page calls `useBuddyPage(page)` (`utils/buddyPageStore.ts`): Today/Reflection in `DailyRoutinePage`, `DefaultRoutineEditor` for the active routine, Personal Setting. Unmount resets to `OTHER`.
- `utils/buddyChanges.ts` is a tiny bus. Subscribers via `useBuddyChanges`: `useDailyPlan` (`DAY`, recorded reload = one undo step), `useReflectionMode` (`REFLECTION`/`DAY`), `useDefaultRoutines` (`ROUTINE`), `PersonalTargetPage` (`GOALS`, published by the app when a goal card is saved).

## History (F004, `utils/chatHistory.ts`)
- Loads the newest page (20, backend `history-page-size`) under the greeting, shown oldest → newest (`fetchBuddyHistory`).
- Scrolling to the top or "Show earlier messages" loads older pages; the reading position is kept.
- A failed load shows "Couldn't load earlier messages."; sending still works.

## Morning check-in (F023)
- `AppShell` calls `useMorningCheckIn(user.id, …)`: one `POST /buddy/check-in` (`api/buddyCheckIn.ts`) per `userId|device date` per tab (module-level key, so StrictMode and remounts never repeat it), on mount and when the tab turns visible on a new date, after `syncTimeZone`. Errors are ignored.
- The message goes through `publishBuddyMessage` (`utils/buddyMessages.ts`, `appendIfNew` by `seq`) to `BuddyChat`; the shell opens the panel with `auto`: focus stays put on wide screens, moves to "Close Buddy" on phone width.
- Switch: account setting `morningCheckIn` (Profile → Preferences).

## To-dos (F030)
- `BuddyPanel` passes `renderTodoDeletion={todoDeletionRenderer()}` (`features/todo`); `BuddyChat` never imports `todo`. The card deletes only on confirm, then publishes `TODO`.
- To-do views reload on `TODO` and `DAY` (`affectsTodos`).
