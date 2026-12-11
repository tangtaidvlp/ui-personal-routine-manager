import { apiRequest } from '../../../lib/api.ts'

export type AppEventKind = 'APP_OPENED' | 'BUDDY_MESSAGE' | 'BUDDY_UNDONE' | 'REFLECTION_WRITTEN' | 'GOAL_EDITED' | 'ROUTINE_EDITED'

/** Usage event for analytics (specs/F025 contracts/events-api.md). Fire and forget: never blocks or fails an action. */
export function recordAppEvent(userId: string, kind: AppEventKind): void {
  apiRequest(`/api/v1/users/${encodeURIComponent(userId)}/events`, { method: 'POST', json: { kind } }).catch(() => {})
}
