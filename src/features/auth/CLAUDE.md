# auth (session)

- `App.tsx` is only `useAuthSession()` + `AuthContext.Provider` + routes + guards (`RequireOnboarded` → `/auth` or `/onboarding`; `/auth` and `/onboarding` redirect when already past them).
- `hooks/useAuthSession.ts` owns `user`, `isOnboardCompleted`, `isChecking` (`isLoggedIn` is derived from `user`) and `signIn`, `signUp`, `verifyEmail`, `sendVerificationCode`, `signOut`, `markOnboarded`. Sign-up starts no session.
- On mount, `POST /auth/refresh` tries silent re-auth via the httpOnly cookie.
- Sign-in, email verification and silent refresh share one `startSession`: `setAccessToken()` (`lib/api.ts`, B008) → `toAuthUser()` (JWT claims `sub`/`email`/`name`) → `loadUserSettings` in the background → onboarding status and `syncTimeZone` in parallel → set the user last, so routing goes straight to the right page.
- `signOut`: `await resetUserSettings()`, call logout (errors only logged), then clear the user and the token.
- The hook registers the shared 401 `refresh()` with `setUnauthorizedHandler`. If the refresh fails, the session is cleared and routing shows sign-in.
- `api/auth.ts`: every `/auth/*` call, the onboarding status, `decodeJwt`.
- `AuthPage` (F044): logo and name ("Mil" orange, "os" blue) above the form's card on the right, the static `AboutPanel` on the left, half the width each; under 1240px only the form shows; phones (≤ 760px) have a blue brand bar (`--color-brand-bar`, the same in both themes; the logo has a white border, dark in dark theme) and no card, the form centred under the bar; one form at a time (forms named "Sign in" / "Sign up"; e2e finds them by that), switched by the one link under it. `AuthField` is the labelled input with the show-password button; `utils/authChecks.ts` checks email and password (forms are `noValidate`).
- `AuthPage` owns its fields, errors and mode; props are only `onSignIn` / `onSignUp` / `onVerifyEmail` / `onSendCode` (failures arrive as thrown `ApiError`s).
- Email verification (F043): `components/VerifyEmailForm` (form "Verify email"; one transparent input over six decorative boxes, styles partly from `AuthPage.module.css`) replaces the form and link after sign-up, or when sign-in fails with 403 (right password, unverified). The email and password for it stay in `AuthPage` state only (never storage or URL). Server messages (wrong code, 429 wait) are shown as is.
- E2E reads the code from Mailpit on 8025 (`.claude/rules/e2e.md`).
- `OnboardingPage` owns its completing/error state and calls `markOnboarded()` after `completeOnboarding()`.
