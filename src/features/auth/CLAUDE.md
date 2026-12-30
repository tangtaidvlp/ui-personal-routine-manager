# auth (session)

- `App.tsx` is only `useAuthSession()` + `AuthContext.Provider` + routes + guards (`RequireOnboarded` → `/auth` or `/onboarding`; `/auth` and `/onboarding` redirect when already past them).
- `hooks/useAuthSession.ts` owns `user`, `isOnboardCompleted`, `isChecking` (`isLoggedIn` is derived from `user`) and `signIn`, `signUp`, `signOut`, `markOnboarded`.
- On mount, `POST /auth/refresh` tries silent re-auth via the httpOnly cookie.
- Sign-in and silent refresh share one `startSession`: `setAccessToken()` (`lib/api.ts`, B008) → `toAuthUser()` (JWT claims `sub`/`email`/`name`) → `loadUserSettings` in the background → onboarding status and `syncTimeZone` in parallel → set the user last, so routing goes straight to the right page.
- `signOut`: `await resetUserSettings()`, call logout (errors only logged), then clear the user and the token.
- The hook registers the shared 401 `refresh()` with `setUnauthorizedHandler`. If the refresh fails, the session is cleared and routing shows sign-in.
- `api/auth.ts`: every `/auth/*` call, the onboarding status, `decodeJwt`.
- `AuthPage` (F041): one panel (full screen on phones), a Sign in / Sign up switch over one form at a time (forms named "Sign in" / "Sign up"; e2e finds them by that). Social buttons are on Sign up and do nothing yet, as does "Forgot Password?".
- `AuthPage` owns its fields, errors and mode; props are only `onSignIn` / `onSignUp` (failures arrive as thrown `ApiError`s).
- `OnboardingPage` owns its completing/error state and calls `markOnboarded()` after `completeOnboarding()`.
