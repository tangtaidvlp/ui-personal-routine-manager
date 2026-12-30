---
paths:
  - "**/*.css"
  - "**/*.tsx"
  - "**/*.jsx"
---

# Styling

Plain CSS, no framework. System font, no web font. Token contract: `specs/F031-theme-foundation/contracts/tokens.md`; visual rules: `../milos-design-rules.md`.

## Three layers
1. **Tokens** `src/styles/tokens.css`: primitives + semantic tokens, both themes. Use semantic tokens (`var(--color-accent)`, `var(--color-text-secondary)`), never a raw hex/rgb.
2. **Primitives** `src/styles/base.css`: generic `.ui-*` classes (`.ui-btn`, `.ui-btn-primary`, `.ui-icon-btn`, `.ui-card`, `.ui-pill`, `.ui-segmented`, `.ui-notice`), no domain knowledge.
3. **Component styles** (T001): `Foo.module.css` next to `Foo.tsx`, scoped by Vite CSS Modules. Move a component's rules out of `App.css` when you touch it; no big bang. Done so far: the board (`features/board/components/*.module.css`), `DateNav.module.css`, `PhoneCard.module.css`, the Buddy chat (`features/buddy-chat/components/*.module.css`), `RadialDayChart.module.css`.

## Shared controls
- "Pick one" switch: `.ui-segmented` + `.ui-segmented-btn`; the picked part is `.active` or `aria-selected` / `aria-pressed` / `aria-checked="true"`.
- Buttons: `.ui-btn` (`.is-active` and `.ui-btn-primary` are solid blue), flat. Height is `--control-height` (36px, 40px at ≤ 760px).
- Fields get their look from a low-specificity default in `base.css`: don't restate border or radius, never add a focus border, outline or ring to a text field or textarea (the blue caret shows focus). Every other control keeps a visible focus ring. At ≤ 760px field text is forced to 16px (iOS zoom).
- Blue text and icons use `--color-accent-text`; `--color-accent` is for solid fills. Shadows: menus and notices only (older screens still have some until restyled).
- Brand artwork: `components/icons/brand.tsx` (`MilosLogo`, `BuddyFace`, `DefaultAvatar`), colours `--color-art-*`; `public/favicon.svg` repeats the logo with literal colours.

## Rules
- Values only from tokens. `src/styles/noRawColors.test.ts` scans everything outside `tokens.css`, `.module.css` included. Allowlist: brand logos in `AuthPage.tsx`, the `<input type="color">` default in `PaletteSwatches.tsx`.
- `src/styles/contrast.test.ts` checks WCAG AA contrast of token pairs in both themes.
- A component styles only its own elements, never a child's classes; pass a prop or `className`.
- Variants use `data-*` attributes or props, not new global classes.
- Promote a pattern to `base.css` as `.ui-*` only once a second feature needs it.
- Global CSS left: `src/App.css` (`.ob-*` onboarding/board, `.drt-*` default routine, `.dr-*` daily, `.wt-*` walkthrough, `.rf-*` reflection) and `src/components/layout/AppShell.css` (shell, sidebar, page header). Classes that code, e2e tests or page-level `[data-*]` rules select by name stay global.

## Theme (F005, F006)
- `tokens.css`: light values in `:root`; `:root[data-theme="dark"]` overrides tier-2 semantic tokens only. Never style per theme anywhere else, except task-card/swatch palette variables.
- `<html data-theme>` is set before first paint by the inline script in `index.html` and kept in sync by `src/theme/useTheme.ts` (module store: `setThemePreference` = user choice, saved to the account when signed in; `applyThemeFromAccount` = loaded value, not saved back).
- Theme is an account setting: `light` / `dark` / `system`. `localStorage["milos.theme"]` is only the device cache for the boot script and signed-out screens (`light`/`dark`, absent = system; keep the encoding so `index.html` needs no change).
- `localStorage["milos.theme.migrated"]` marks that this device already copied its pre-F006 theme to the first account that signed in (`shouldMigrateDeviceTheme`).
- `components/ThemeControl.tsx` (Light / Dark / System radiogroup; variants `sidebar` and `compact` icons only, `full` labelled) sits in the sidebar footer (stacked when folded), More, auth header, onboarding top bar and Profile.

## Task colours
- `resolveTaskColor()` (`features/palette/utils/taskColor.ts`) turns a task's `color` into inline `--task-accent-light/-dark` and `--task-bg-light/-dark`; `.ob-board-task` / `.ob-swatch` pick the pair for the current theme.
- No `--color-task-N-*` tokens exist; an unresolved colour falls back to the neutral card style.
