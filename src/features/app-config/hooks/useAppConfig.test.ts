// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as api from '../api/appConfig.ts'
import { resetAppConfig, useAppConfig } from './useAppConfig.ts'

vi.mock('../api/appConfig.ts')
const mocked = vi.mocked(api)

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  resetAppConfig()
})

describe('useAppConfig', () => {
  it('is false while loading', () => {
    mocked.fetchAppConfig.mockReturnValue(new Promise(() => {}))
    const { result } = renderHook(() => useAppConfig())
    expect(result.current.reflectionEnabled).toBe(false)
    expect(result.current.aheadPlanDays).toBeNull()
  })

  it('is true when loaded on', async () => {
    mocked.fetchAppConfig.mockResolvedValue({ reflectionEnabled: true, aheadPlanDays: 7 })
    const { result } = renderHook(() => useAppConfig())
    await waitFor(() => expect(result.current.reflectionEnabled).toBe(true))
    expect(result.current.aheadPlanDays).toBe(7)
  })

  it('is false when loaded off, with one shared request', async () => {
    mocked.fetchAppConfig.mockResolvedValue({ reflectionEnabled: false, aheadPlanDays: 7 })
    const first = renderHook(() => useAppConfig())
    const second = renderHook(() => useAppConfig())
    await waitFor(() => expect(mocked.fetchAppConfig).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(first.result.current.reflectionEnabled).toBe(false))
    expect(second.result.current.reflectionEnabled).toBe(false)
  })

  it('is false after an error', async () => {
    mocked.fetchAppConfig.mockRejectedValue(new Error('boom'))
    const { result } = renderHook(() => useAppConfig())
    await waitFor(() => expect(console.error).toHaveBeenCalled())
    expect(result.current.reflectionEnabled).toBe(false)
  })
})
