/** The device's IANA time zone (e.g. "Asia/Ho_Chi_Minh"), or null when the browser doesn't report one. */
export function deviceTimeZone(): string | null {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || null
}

/** Send the zone when there is one and it differs from the last value the server accepted. */
export function shouldSendTimeZone(current: string | null, lastSent: string | null): current is string {
  return current !== null && current !== lastSent
}
