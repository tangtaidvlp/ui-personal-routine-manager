# layout (app shell, sidebar)

Rationale: `specs/.done.F002-ui-refactoring/`.

- The shell routes are children of one layout route: `RequireOnboarded` wrapping `AppShell`. `AppShell` renders the sidebar, the page `<Outlet>`, the "Replay tour" slides and the Buddy panel.
- Pages read `user`, `onLogout`, `isMobile`, etc. with `useShellContext()` and start with `<PageHeader>` (burger on narrow screens, title, actions). No Sign out in the header; it lives on Profile.
- F030: the second nav entry is "To-do" (`/todos`, id `todos`, `ChecklistIcon`); the page lives in `features/todo`.
- F026: the fourth nav entry is "Personal Setting" (`/personal-setting`, id `personal-setting`); the page lives in `features/personal-target`.
- F029: the fifth nav entry is "Lessons" (`/lessons`, id `lessons`, `LightbulbIcon`); the page lives in `features/lessons`.
- `/profile` is not in `NAV_ENTRIES`: the sidebar user block is a `NavLink` to it ("Open profile"); the collapsed rail shows the avatar as the same link. `/dashboard` redirects old bookmarks to `/today`.

## Sidebar
- Shown on wide screens by default; the choice is stored in `localStorage["milos.sidebar.collapsed"]` (`sidebarPreference.ts`).
- ≤ 760px: opens from a burger as an overlay; closes on pick, backdrop, Escape.

## Buddy panel state (F022, F024)
- `AppShell` owns the open state and sets `data-buddy="open|closed"` on `.app-shell`.
- Wide screens: stored per device in `localStorage["milos.buddy.open"]` (`buddyPreference.ts`); first visit = open; only `"false"` means hidden. Phone width: always starts closed, not stored.
