# onboarding

Rationale: `../specs/F045-remake-onboarding/`.

`OnboardingPage`, `SetupSteps` (+ `content/setupSteps.ts`) and `completeOnboarding`; the editor comes from `features/default-routine/`. The editor's `.ob-*` classes are global (App.css); the page frame is `OnboardingPage.module.css`.

- Three steps (`useState`, always 1 on a visit, nothing persisted): set up the routine, Buddy, results. Steps 1 and 2 have "Next"; step 3 has "Got it", which ends the guiding (`step` null): the panel keeps the steps as plain text (no highlight, no buttons), the bar keeps only the brand.
- From 1200px: blue panel | board card | Buddy (340px). Below: the blue bar on top; 761 to 1199px board and Buddy side by side; ≤ 760px one at a time (`mobileView`, root `data-mobile-view`) with a Schedule | Buddy switch in the board's tools row and at the bottom of the chat. Step 2 shows the chat, steps 1 and 3 the board.
- Dimming (steps 1, 2): from 761px one dark layer (z-index 3) under the bright parts (current step z-index 4, plus board or Buddy); pressing it goes on. Dimmed parts are `inert`. Phones dim only the bottom row (`isToolbarDimmed`). Dialogs are native modals (top layer), so they open above.
- A step change moves focus to the new step; not on first load. In step 3 the panel's other steps are buttons back; "Got it" moves focus to "Let's go".
- Board card: "Daily routine", "Let's go" (finishes: `POST /api/users/{userId}/onboarding/complete`; the GET of that path returns `{ onboardCompleted }`).
- One `BuddyChat` in the aside (the user's one conversation, F022) with a two-bubble greeting and an example message. Every other page uses the Buddy panel.
