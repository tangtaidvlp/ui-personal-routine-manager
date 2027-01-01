/** The message to show before anything is sent, or null when the email is usable. */
export function checkEmail(email: string): string | null {
  return /^\S+@\S+\.\S+$/.test(email.trim()) ? null : 'Enter your email address.'
}

/** Same for an email and a password. */
export function checkCredentials(email: string, password: string): string | null {
  const emailProblem = checkEmail(email)
  if (emailProblem) return emailProblem
  if (!password) return 'Enter your password.'
  return null
}
