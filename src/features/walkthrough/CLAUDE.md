# walkthrough (intro slides + guided tour)

Rationale: `specs/.done.002-onboarding-instruction/`.

- `OnboardingPage` opens it on every visit until onboarding is done; "How it works" replays it there. After onboarding, "Replay tour" (sidebar account menu, or More on phones; rendered by `AppShell`) replays the slides only.
- Text lives in `content/walkthroughContent.ts`, mirrored from `walkthrough-script.md`.
- The tour finds targets by `data-tour="…"` on the setup screen and uses the first visible match, so `add-task` sits on both the "+ Add task" header button and the phone FAB.
