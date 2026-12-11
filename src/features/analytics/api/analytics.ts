import { apiRequest } from '../../../lib/api.ts'
import type { Analytics, AnalyticsRange } from '../types/analytics.ts'

/** Usage analytics API (specs/F025-usage-analytics contracts/analytics-api.md). */
export function fetchAnalytics(userId: string, days: AnalyticsRange): Promise<Analytics> {
  return apiRequest<Analytics>(`/api/v1/users/${encodeURIComponent(userId)}/analytics?days=${days}`, { method: 'GET' })
}
