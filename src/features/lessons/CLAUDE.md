# lessons (F029)

Rationale: `specs/F029-self-lessons/`. Page `/lessons` (nav "Lessons"): plain-text notes about yourself. Buddy does not read them yet.
- `LessonsPage` is a lined-paper notebook (tokens `--color-paper*`, serif system font), oldest first (the API sends newest first); a new one is added at the end and scrolled into view without focusing it; a line is the button "Change lesson: …". The subtitle must not claim Buddy sees the notes (F038 FR-003). Text renders as plain text (`white-space: pre-wrap`), never HTML, never clamped.
- Web lines are 48px and every row is a whole number of them; phones put the date over the text with a rule between lessons.
- "Write" (the shared `.ui-btn-primary`) floats on the paper and goes at the limit, with a line saying why; the last line is always the hint "What did you learn about yourself today?", which opens the form too (not at the limit). Dates are `01/01/27` (`src/utils/formatDayMonthYear.ts`), black (`--color-paper-date`), dots orange.
- `LessonForm` is an `EditDialog` (≤ 1000, characters left from 900, Enter saves on web and Shift+Enter adds a line; on phones Enter adds a line).
- `utils/lessonRules.ts` mirrors the backend `LessonRules` (same messages). The limit is a backend app setting; the page only reads `limit` from the list. `api/lessons.ts`: `GET/POST /api/v1/users/{id}/lessons`, `PUT/DELETE …/{lessonId}`.
- 404 on edit/delete shows a message and reloads the list; 409 (cap) shows the server message in the dialog.
