import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiRequest } from '../../../lib/api.ts'
import { recordAppEvent } from './appEvents.ts'

vi.mock('../../../lib/api.ts')

beforeEach(() => vi.resetAllMocks())

describe('recordAppEvent', () => {
  it('posts the kind', () => {
    vi.mocked(apiRequest).mockResolvedValue(undefined)
    recordAppEvent('u1', 'APP_OPENED')
    expect(apiRequest).toHaveBeenCalledWith('/api/v1/users/u1/events', { method: 'POST', json: { kind: 'APP_OPENED' } })
  })

  it('swallows a rejected request', async () => {
    vi.mocked(apiRequest).mockRejectedValue(new Error('offline'))
    expect(() => recordAppEvent('u1', 'APP_OPENED')).not.toThrow()
    await new Promise((resolve) => setTimeout(resolve))
  })
})
