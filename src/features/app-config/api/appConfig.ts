import { apiRequest } from '../../../lib/api.ts'

export type AppConfig = { reflectionEnabled: boolean; aheadPlanDays: number }

/** F024: app-wide switches from the backend. */
export function fetchAppConfig(): Promise<AppConfig> {
  return apiRequest<AppConfig>('/api/v1/app-config', { method: 'GET' })
}
