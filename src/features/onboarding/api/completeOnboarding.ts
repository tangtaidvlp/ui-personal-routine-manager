import { apiRequest } from '../../../lib/api.ts'

export async function completeOnboarding(userId: string): Promise<void> {
  await apiRequest<unknown>(`/api/users/${userId}/onboarding/complete`, {
    method: 'POST',
  })
}
