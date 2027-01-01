---
paths:
  - "**/*.css"
  - "**/*.tsx"
  - "**/*.jsx"
---

# Styling

Plain CSS, no framework. System font, no web font. Token contract: `specs/.done.F031-theme-foundation/contracts/tokens.md`; visual rules: `../milos-design-rules.md`.

## Three layers
1. **Tokens** `src/styles/tokens.css`: primitives + semantic tokens, both themes. Use semantic tokens (`var(--color-accent)`, `var(--color-text-secondary)`), never a raw hex/rgb.
2. **Primitives** `src/styles/base.css`: generic `.ui-*` classes (`.ui-btn`, `.ui-btn-primary`, `.ui-icon-btn`, `.ui-card`, `.ui-segmented`, `.ui-notice`, `.ui-field`, `.ui-load-error`, `.alert`, `.spinner`), no domain knowledge.
3. **Component styles** (T001): `Foo.module.css` next to `Foo.tsx`, scoped by Vite CSS Modules. What is global is listed below.

## Shared controls
- "Pick one" switch: `.ui-segmented` + `.ui-segmented-btn`; the picked part (`--color-buddy-bg` with `--color-buddy-text`) is `.active` or `aria-selected` / `aria-pressed` / `aria-checked="true"`.
- Buttons: `.ui-btn` (`.is-active` and `.ui-btn-primary` are solid blue, `.ui-btn-black` is black with white text in both themes), flat. Height is `--control-height` (36px, 40px at ≤ 760px).
- A hint (`::placeholder`) differs from the typed text only in colour (F046); no weight or size of its own.
- Fields get their look from a low-specificity default in `base.css`: don't restate border or radius, never add a focus border, outline or ring to a text field or textarea (the blue caret shows focus). Every other control keeps a visible focus ring. At ≤ 760px field text is forced to 16px (iOS zoom).
- Setup steps (F045): `--color-step-1..3` with `--color-step-ink`, `--color-dim` for parts not in use.
- Blue text and icons use `--color-accent-text`; `--color-accent` is for solid fills. The links under the sign-in forms and the board view icon that isn't picked are the exception: `--color-secondary-text` (orange). Shadows: menus, notices and the sign-in card only (older screens still have some until restyled).
- Brand artwork: `components/icons/brand.tsx` (`MilosLogo`, `BuddyFace`, `DefaultAvatar`), colours `--color-art-*`; `public/favicon.svg` repeats the logo with literal colours.

## Rules
- Values only from tokens. `src/styles/noRawColors.test.ts` scans everything outside `tokens.css`, `.module.css` included. Allowlist: the `<input type="color">` default in `PaletteSwatches.tsx`.
- `src/styles/contrast.test.ts` checks WCAG AA contrast of token pairs in both themes.
- A scroll box that holds `.visually-hidden` text needs `position: relative`; else that text stretches the page (B022).
- Full-height boxes use `100dvh`, never `100vh` (taller than the visible area on phones).
- A component styles only its own elements, never a child's classes; pass a prop or `className`.
- Variants use `data-*` attributes or props, not new global classes.
- Promote a pattern to `base.css` as `.ui-*` only once a second feature needs it.
- Global CSS left: `src/App.css` (the `.ob-*` board and its frame), `src/styles/base.css` and `src/components/layout/AppShell.css` (shell, sidebar, page header). Classes that code or e2e tests select by name (`.dr-page`, `.dr-canvas-card`, `.ob-*`) stay as they are.

## Theme (F005, F006)
- `tokens.css`: light values in `:root`; `:root[data-theme="dark"]` overrides tier-2 semantic tokens only. Never style per theme anywhere else, except task-card/swatch palette variables.
- `<html data-theme>` is set before first paint by the inline script in `index.html` and kept in sync by `src/theme/useTheme.ts` (module store: `setThemePreference` = user choice, saved to the account when signed in; `applyThemeFromAccount` = loaded value, not saved back).
- Theme is an account setting: `light` / `dark` / `system`. `localStorage["milos.theme"]` is only the device cache for the boot script and signed-out screens (`light`/`dark`, absent = system; keep the encoding so `index.html` needs no change).
- `localStorage["milos.theme.migrated"]` marks that this device already copied its pre-F006 theme to the first account that signed in (`shouldMigrateDeviceTheme`).
- `components/ThemeControl.tsx` (Light / Dark / System radiogroup; variants `sidebar` and `compact` icons only, `full` labelled) sits in the sidebar footer (stacked when folded), More, the sign-in top bar, the onboarding steps (panel or bar) and Profile.

## Task colours
- `resolveTaskColor()` (`features/palette/utils/taskColor.ts`) turns a task's `color` into inline `--task-accent-light/-dark`; the timeline card (`TaskBlock.module.css`), the swatches and the category buttons pick the pair for the current theme. `--task-solid` is the same colour deep enough for white text in both themes (`--color-category-picked-<id>`; custom colours get their lightness capped): current task, category buttons (F046).
- No `--color-task-N-*` tokens exist; an unresolved colour falls back to the neutral card style.
