# buddy-noticed ("What Buddy noticed", F021)

Rationale: `specs/F021-buddy-shared-context/`.

- `BuddyNoticedSection` is the last section (`PageSection`, F040) of the Analytics page (moved from Personal Setting (then Personal Target) in F025). It lists patterns Buddy found in the last week: `text` as plain text + "Noticed 17 Nov".
- Per-item "Clear" is optimistic and restored with a message on failure. "Clear all" sits behind `ConfirmDialog`. States: empty, loading, error + Retry.
- `api/noticedItems.ts`: `GET /api/v1/users/{id}/noticed-items`, `DELETE …/{itemId}`, `DELETE …/noticed-items`. `utils/noticedItems.ts` parses defensively.
- Setting `showBuddyNoticed` (boolean, default on; `settingsSchema.ts`; store setter `setShowBuddyNoticed`, reverted with the save-failure notice): a switch in Profile → Preferences. When off, or while settings load, the page neither renders nor fetches the section.
