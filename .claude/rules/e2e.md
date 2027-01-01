---
paths:
  - "e2e/**"
---

# E2E (Playwright)

- Headless Chromium. Every run registers a fresh user.
- Needs Mailpit on 8025 (SMTP 1025; the backend's `docker-compose.yml`): sign-up reads its email code there. `E2E_MAILPIT_URL` overrides the address.
- Helpers (`e2e/helpers.ts`): `registerAndOnboard`, `signUpAndOnboard`, `signUp` (ends on the code step), `verifyEmail`, `readVerificationCode`, `signIn`, `signOut`, `trackAppConfig`, `openAddTask` ("More" → "Add a task").
- `registerAndOnboard` waits for the F023 check-in response and closes the auto-opened Buddy panel unless `{ keepCheckIn: true }`.
- `trackAppConfig(page)` before sign-in; `reflectionEnabled()` / `aheadPlanDays()` then resolve from the app-config response Today loads.

## Backend per journey
- `buddy-panel`, `morning-check-in`, `reflection`: mock AI, `SPRING_AI_ACTIVE=false`.
- Reflection is off by default (F024), so `reflection-off` runs and `reflection` skips. Only to test reflection itself, start the backend with `APP_REFLECTION_ENABLED=true`; then `reflection-off` skips.
- `today-board`: the overnight two-part test skips while `OVERNIGHT_TASKS_ENABLED` is off; the time-zone test uses `Pacific/Kiritimati` (F020).

## Journeys
- `accessibility` (F042): axe (WCAG 2.2 A/AA) on every signed-in page and its menus, forms and Buddy card at 1440/390 px in both themes, one user per size and theme. Only the usage bar (`[data-usage-bar]`, white hours) is excluded.
- `email-verification` (F043): wrong code; unverified sign-in opens the code step and the first code works; "Send a new code" counts down a minute first.
- `password-reset` (F047): email, code, new password, sign in with it, other device signed out; unknown email looks the same; axe and no sideways scroll on every step at 1440/320 px.
- `sign-in-onboarding` (F041, F045): failed sign-in, sign-up, email code step, the three setup steps (dimmed parts out of reach, first-task card, step back, phone Schedule | Buddy switch), "Let's go"; axe on every step at 1440/390 px in both themes; sign-in screens and setup steps fit 320px.
- `personal-target` (page is "Personal Setting"): add/edit/limit/delete goals; Buddy tone; Buddy chat kept after reload; Buddy refuses an unrealistic goal and its suggestion saves; F021 "What Buddy noticed" empty state (on Analytics since F025); F026 category added, used on a task, deleted.
- `buddy-panel` (F022): one panel and conversation across pages; a Buddy change shows on the board and undoes in one step; phone card (60%, dark area closes, unsent text kept); a short conversation starts at the top (B023); axe WCAG 2.2 AA at 1440/320 px in both themes.
- `radial-view`: Circle view on Today and Default routine; F019 Push mode, swap, 3-task limit; F046 one scroll on phones.
- `morning-check-in` (F023): Buddy welcomes a new user once; 390 px card with focus on Close.
- `settings-persistence`: settings survive reload, incl. F021 `showBuddyNoticed` and F023 `morningCheckIn`.
- `today-board`: tools row and "More" (keyboard and phone), no overflow while narrowing, task dialog, Reset day.
- `undo` (F018): keys and buttons, delete restored, Cmd+Z in the Buddy input keeps the board, reload clears; Default routine; fits 320px.
- `ahead-planning` (F028): tomorrow shows "Plan this day" (Timeline and Circle), planning keeps the day; today+N+1 shows the limit (N from app-config).
- `lessons` (F029): add, edit, reload keeps it, delete.
- `profile`, `reflection`, `reflection-off`.
