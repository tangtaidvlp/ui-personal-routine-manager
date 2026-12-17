# lessons (F029)

Rationale: `specs/F029-self-lessons/`. Page `/lessons` (nav "Lessons"): plain-text notes about yourself. Buddy does not read them yet.
- `LessonsPage` lists newest first with "n / limit"; inline `LessonForm` (≤ 1000, count); delete via `ConfirmDialog`. Text renders as plain text (`white-space: pre-wrap`), never HTML.
- `utils/lessonRules.ts` mirrors the backend `LessonRules` (same messages). The limit is a backend app setting; the page only reads `limit` from the list. `api/lessons.ts`: `GET/POST /api/v1/users/{id}/lessons`, `PUT/DELETE …/{lessonId}`.
- 404 on edit/delete shows a message and reloads the list; 409 (cap) shows the server message in the form.
