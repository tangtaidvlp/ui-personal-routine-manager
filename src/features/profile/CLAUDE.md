# profile (F006)

- `ProfilePage` plain `PageSection`s: Account (`DefaultAvatar`, name = username, else email; read-only), Plan (`GET /api/v1/users/{id}/profile`; everyone is "Free plan"), Preferences (`ThemeControl variant="full"`, board zoom stepper, `showBuddyNoticed` and `morningCheckIn` switches) then a Sign out button at the end, on the right of the column.
- A failed profile load still shows what sign-in knew.
