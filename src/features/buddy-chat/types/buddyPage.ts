/** The page in view, sent with every Buddy message (specs/F022 contracts/buddy-chat-api.md). */
export type BuddyPage =
  | { kind: 'TODAY'; date: string }
  | { kind: 'REFLECTION'; date: string }
  | { kind: 'DEFAULT_ROUTINE'; routineId: string }
  | { kind: 'PERSONAL_TARGET' }
  | { kind: 'OTHER' }

/** What a Buddy reply changed; pages showing that data reload. `GOALS` is made by the app when a goal card is saved. */
export type BuddyChange =
  | { scope: 'DAY'; date: string }
  | { scope: 'ROUTINE'; routineType: 'DAILY' | 'WEEKEND' }
  | { scope: 'REFLECTION'; date: string }
  | { scope: 'GOALS' }
  | { scope: 'TODO' }
