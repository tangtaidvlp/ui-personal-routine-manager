/** The message to show before anything is sent, or null when both fields are usable. */
export function checkCredentials(email: string, password: string): string | null {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Enter your email address.'
  if (!password) return 'Enter your password.'
  return null
}
