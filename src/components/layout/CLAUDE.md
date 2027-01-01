# layout (app shell, sidebar, tab bar)

Rationale: `specs/.done.F032-app-shell/`; visual rules `../milos-design-rules.md` §6, §7.

- The shell routes are children of one layout route: `RequireOnboarded` wrapping `AppShell`. `AppShell` renders the sidebar (wide) or `TabBar` (≤ 760px), the page `<Outlet>` and the Buddy panel.
- Wide: rounded panels on the page colour, 12px apart; only page content scrolls. Phone: edge to edge, tab bar at the bottom.
- Pages read `user`, `onLogout`, `isMobile`, etc. with `useShellContext()` and start with `<PageHeader>` (title, actions). No Sign out in the header; it lives on Profile.
- `navEntries.ts` is the one page list for the sidebar, tab bar and More: `isTab` = on the tab bar, the rest are under More. The current page is soft blue (`--color-accent-soft`) with `--color-accent-text` in both the sidebar and the tab bar (F046). `/profile` isn't in it (account link at the sidebar's bottom on web, account row on More).
- `PageHeader` adds the "Back to More" arrow (phone, pages under More) and the "Need me?" button with Buddy's mirrored face (wide, Buddy hidden). On phones Buddy opens from the tab bar ("Buddy"). Both use `buddyLauncherRef`, which gets focus back on close.
- `/more` (`MorePage`) is phone only; wide screens redirect to `/today`.
- `/dashboard` redirects old bookmarks to `/today`.

## Sidebar
- Wide screens only; 228px, or 72px folded with the same entries as icons and name tips (`.ui-tip`). The choice is stored in `localStorage["milos.sidebar.collapsed"]` (`sidebarPreference.ts`).
- Short windows: the nav list scrolls; theme switch and account stay.

## Buddy panel state (F022, F024)
- On phones Buddy is a modal card, so the browser makes the page and tab bar inert.
- `AppShell` owns the open state and sets `data-buddy="open|closed"` on `.app-shell`.
- Wide screens: stored per device in `localStorage["milos.buddy.open"]` (`buddyPreference.ts`); first visit = open; only `"false"` means hidden. Phone width: always starts closed, not stored.
