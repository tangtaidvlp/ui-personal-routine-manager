# profile (F006)

- `ProfilePage` cards: Account (name = username, else email; read-only), Plan (`GET /api/v1/users/{id}/profile`; everyone is "Free plan"), Preferences (`ThemeControl variant="full"`, board zoom stepper, `showBuddyNoticed` and `morningCheckIn` switches) and Sign out.
- A failed profile load still shows what sign-in knew.
