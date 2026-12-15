import { useEffect, useState } from 'react'
import { fetchAppConfig, type AppConfig } from '../api/appConfig.ts'

// F024: one request per app load, shared by every caller. A failed request is not kept, so the next mount retries.
let loaded: AppConfig | null = null
let pending: Promise<AppConfig | null> | null = null

function load(): Promise<AppConfig | null> {
  pending ??= fetchAppConfig()
    .then((config) => (loaded = config))
    .catch((failure) => {
      console.error('Failed to load app config:', failure)
      pending = null
      return null
    })
  return pending
}

/** For tests: forget the cached config. */
export function resetAppConfig(): void {
  loaded = null
  pending = null
}

/** `reflectionEnabled` is false and `aheadPlanDays` null while loading and on error. */
export function useAppConfig(): { reflectionEnabled: boolean; aheadPlanDays: number | null } {
  const [config, setConfig] = useState<AppConfig | null>(loaded)
  useEffect(() => {
    let active = true
    void load().then((result) => {
      if (active && result) setConfig(result)
    })
    return () => { active = false }
  }, [])
  return { reflectionEnabled: config?.reflectionEnabled === true, aheadPlanDays: config?.aheadPlanDays ?? null }
}
