# CLAUDE.md

Feature detail lives in `src/features/<name>/CLAUDE.md`, `src/components/CLAUDE.md`, `src/components/layout/CLAUDE.md` and `.claude/rules/` (styling, e2e). Specs and rationale: the workspace `../specs/` (finished: `specs/.done.*`); spec paths below are relative to it.

## Status

- Frontend v1.0.0 is live (tag `v1.0.0`): a push to `main` deploys `dist/` to GitHub Pages (`.github/workflows/deploy.yml`). AWS S3 + CloudFront exists only as notes (`notes/deploy-secrets-notes.md`), no workflow.
- Backend deployed on AWS EC2, not yet production v1. <!-- TODO: confirm --> Reflection is switched off for everyone (F024, backend default). Bugs: `AI-project-docs/bugs/`.

## Commands

```bash
pnpm dev              # Start Vite dev server on the LAN; /api is proxied to the backend at localhost:8080
pnpm build            # Type-check (tsc -b) then bundle with Vite → dist/
pnpm build:milos      # Build then copy dist/ → milos-ui-1.0.0/ (for external deploy)
pnpm lint             # Run oxlint on src/
pnpm preview          # Preview production build locally
pnpm test             # Vitest: logic tests (*.test.ts, Node) + React component tests (*.test.tsx, jsdom)
pnpm test:e2e         # Playwright, headless Chromium (e2e/); needs backend, Mailpit on 8025 and `pnpm dev` running
```

## Testing

Testing Trophy (constitution Principle II): types and lint catch cheap bugs, unit tests cover logic, a few Playwright journeys cover the core flows. The suite is a guardrail against silent breakage, not a coverage exercise.

| Layer | What | Where / tool | Command |
|---|---|---|---|
| Static | Typos, wrong props, broken imports | Strict TypeScript (`tsc -b`), oxlint | `pnpm build`, `pnpm lint` |
| Unit | Every pure function, reducer, schema or transformer, with edge cases (empty, null, zero, negative, malformed) | `*.test.ts` next to the code; Vitest in Node | `pnpm test` |
| Component | Only complex widgets: multi-step flows, conditional forms, stateful lists. Not simple buttons, headers or static pages; existing simple tests stay, add no new ones | `*.test.tsx` next to the code; Testing Library; `// @vitest-environment jsdom` at the top | `pnpm test` |
| E2E | About 10 core journeys (`e2e/*.spec.ts`): register/onboard/sign in-out, default and daily routine, reflection, settings, profile, Buddy, accessibility | Playwright; see `.claude/rules/e2e.md` | `pnpm test:e2e` |

Rules:
- **Test user behaviour, not implementation.** Query by role, label or text (`getByRole`, `getByLabelText`, `getByText`). Never assert on internal state, hook calls or CSS classes.
- **No snapshot tests.** Never create `.snap` files.
- **Fake the backend at the feature's API module** with `vi.mock('../api/<module>.ts')` (example: `settings/hooks/useUserSettings.test.ts`). Don't mock custom hooks or child components; don't add MSW.
- **No coverage targets.** Spend tests on core journeys (e2e) and pure logic (unit).
- **Keep the targeted style checks:** `src/styles/contrast.test.ts` and `src/styles/noRawColors.test.ts`. Skip visual regression and Storybook interaction tests. The one accessibility suite is `e2e/accessibility.spec.ts`; add a new page or open state to it.
- **Bug fixes start with a failing test** at the layer where the bug lives: unit (logic), component (widget), Playwright (journey).
- **Workflow:** a built or changed feature updates its Playwright journey and adds unit tests for new logic. Before committing: `pnpm lint && pnpm test`, plus `pnpm test:e2e` for touched journeys.
- `src/test/setupDom.ts` adds jest-dom matchers and cleanup only when a DOM exists. Test files are type-checked by `tsconfig.test.json` (`*.test.tsx`, `src/test/`, `e2e/`); `tsconfig.app.json` excludes them.

E2E setup: backend with `SPRING_PROFILES_ACTIVE=fast SPRING_AI_ACTIVE=false ./gradlew bootRun` (reflection stays off), with Mailpit running (inbox on 8025, from the backend's `docker-compose.yml`), then `pnpm dev`, then `pnpm test:e2e`. First time: `pnpm exec playwright install chromium`.

Visual polish is checked by hand with the feature's `quickstart.md`.

## Architecture

- React 19 SPA, TypeScript, Vite 8, React Router 7. Flow: Auth → Onboarding → app shell (`src/components/layout/`).
- `HashRouter`, not `BrowserRouter`: routes sit after `#`, so GitHub Pages always serves `index.html`.
- Feature-based folders: `src/features/<name>/{api,components,pages,types,hooks,utils}` (add `hooks/`, `utils/` only when needed). App setup in `src/app/`, fetch wrapper in `src/lib/`, flags in `src/config/featureFlags.ts`.
- Shared code never lives in a page's feature: generic UI → `src/components/`; a pure function used by 2+ features → `src/utils/`; a domain widget used by 2+ features → a building-block feature with no page (`board`, `buddy-chat`, `undo`).
- A feature never imports another feature's page. `import/no-cycle` (oxlint) is an error.

## Cross-feature contracts

- Every HTTP call goes through `apiRequest` (`src/lib/api.ts`) in a feature's `api/` module, with the full path (`/api/v1/...`, `/api/routine-manager/...`). Errors are `ApiError` (`status`, backend `message`; network failure = status 0).
- `apiRequest` sends `credentials: 'include'` and `Authorization: Bearer` from the in-memory token (`setAccessToken()`; a per-call `token` overrides). A 401 on a non-`/auth/` call triggers one shared refresh, then one retry. Every call sends `X-Correlation-Id` (new UUID per call; skipped on a non-secure LAN http origin, where the backend makes one); the backend logs with it. In prod the 401 retry can show a different id; match it by user id and time.
- Page handlers passed to boards (`onPersistTaskChange` etc.) must resolve only after reloading the routine; the board stays locked until then.
- Every plan or routine change in `useDailyPlan` / `useDefaultRoutines` goes through the `change()` helper so undo records it (`features/undo/CLAUDE.md`).
- Pages register with `useBuddyPage(page)` and react to Buddy edits with `useBuddyChanges` (`features/buddy-chat/CLAUDE.md`).
- Always use `durationMinutes`, never `endTime − startTime` (overnight tasks end "earlier"). Never send `endTime` in requests; the server computes it.
- Search for `data-tour=` before renaming or restructuring setup-screen elements: the walkthrough finds its targets by them.
- `BoardProps` (`features/board/types/board.ts`) is the one contract `EditingBoard` and `RadialBoard` both implement; a prop a board ignores is still declared there.

## Mirrors the backend repo (`../ms-personal-routine-manager`): change both

- `settings/utils/settingsSchema.ts` ↔ `UserSettingsRegistry`; Buddy tone ids ↔ the `BuddyTone` enum.
- `personal-target/utils/goalRules.ts` ↔ `GoalRules` (same messages).
- `lessons/utils/lessonRules.ts` ↔ `LessonRules` (same messages); the lesson cap comes from the API (`limit`).
- `todo/utils/todoRules.ts` ↔ the backend to-do rules (same messages); the open to-do cap comes from the API (`limit`).
- `board/utils/overlapCap.ts` (max 3 tasks at one minute) ↔ the API's 409.
- `buddy-chat/utils/buddyReply.ts` ↔ the `BuddyMessageResponse` shape; `buddy-chat/types/buddyPage.ts` (`BuddyPage`, `BuddyChange`) ↔ the F022 contract.
- `src/utils/routineTypeForDate.ts` ↔ `DefaultRoutineService` weekday/weekend rule.
- `reflection/types/reflection.ts` ↔ `specs/.done.F007-reflection/contracts/reflection-api.md`.

## Dev server

- The `/api` proxy drops the `Origin` header; otherwise the backend's CORS returns 403 for a LAN origin.
- `VITE_API_BASE_URL` (both `.env` files) is the backend origin; empty = same origin via the proxy. `.env.development` sets `http://localhost:8080` although its comment says empty, and the proxy targets `https://localhost`. <!-- TODO: confirm which is intended -->
- e2e runs may set a direct backend URL.

## Key conventions

- `.tsx` for components, `.ts` for logic. Still `.jsx`: `CompareBoards` (convert when substantially changed). No `any` without a comment saying why.
- `verbatimModuleSyntax: true`: use `import type` for type-only imports.
- oxlint (`.oxlintrc.json`): rules-of-hooks is an error; non-constant exports warn.
- `pnpm` only, never `npm` or `yarn`.
- Auth state lives in `useAuthSession`; pages read `user` from `AuthContext` (`src/context/AuthContext.ts`) and never set it.
- Keep state where it's used; compute derived values during render. `useEffect` only syncs with things outside React.
- Prefer React 19 Actions / `useTransition` / `useActionState` for forms and mutations. Server data shows loading and error states, never a silent empty state.
- Never put tokens in `localStorage`/`sessionStorage`. Render Buddy output as text or sanitised markdown, never `dangerouslySetInnerHTML`.
- Accessibility (WCAG 2.2 AA): semantic elements before ARIA; every control has a name; full keyboard use with visible, unhidden focus; every drag has a non-drag way; targets ≥ 24×24 px; no horizontal scroll from 320px.

## Styling

- Every colour, spacing, radius, shadow and type value comes from semantic tokens in `src/styles/tokens.css`, never a raw colour (`noRawColors.test.ts` enforces it).
- New and touched components use `Foo.module.css` next to `Foo.tsx`. Details: `.claude/rules/styling.md`.
