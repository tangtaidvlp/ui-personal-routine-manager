import { apiRequest } from '../../../lib/api.ts'
import type { DefaultRoutine } from '../types/routine.ts'

/** The user's daily default routine (the server's default type). */
export async function fetchDefaultRoutine(userId: string): Promise<DefaultRoutine> {
  return apiRequest<DefaultRoutine>(`/api/v1/default-routine/users/${userId}`, {
    method: 'GET',
  })
}
