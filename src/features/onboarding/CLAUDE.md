# onboarding

Only `OnboardingPage` and `completeOnboarding`; the editor comes from `features/default-routine/`.

- Adds to the editor: one `BuddyChat` in the aside (the user's one conversation, F022), "Ready to roll", and the walkthrough (`features/walkthrough/CLAUDE.md`).
- Completion: `POST /api/users/{userId}/onboarding/complete`; the GET of that path returns `{ onboardCompleted }`.
- Phones (≤ 760px): the only page that swaps board and chat. `mobileView` state (`'board'` | `'chat'`) on the root div as `data-mobile-view`, a floating chat button, and "View schedule". Every other page uses the Buddy panel.
