import { ApiError } from '../../../lib/api.ts'
import type { BuddyChange } from '../types/buddyPage.ts'
import type { BuddyReply, GoalProposal, TodoDeletion } from '../types/buddyReply.ts'

/**
 * Reads a Buddy chat response `{ reply, goalProposal, changes, todoDeletion }` (specs/F013
 * contracts/buddy-chat-goal-proposal.md §1). A missing reply text is an error, as before F013;
 * a malformed proposal is dropped so the reply still shows.
 */
export function parseBuddyReply(data: unknown): BuddyReply {
  const value = data && typeof data === 'object' ? (data as Record<string, unknown>) : null
  if (!value || typeof value.reply !== 'string') {
    throw new ApiError(502, 'Invalid AI response payload')
  }
  return { reply: value.reply, goalProposal: parseGoalProposal(value.goalProposal), changes: parseChanges(value.changes), todoDeletion: parseTodoDeletion(value.todoDeletion) }
}

const ROUTINE_TYPES = ['DAILY', 'WEEKEND']

/** Keeps the well-formed `changes` items; a missing list or a malformed item is dropped. */
function parseChanges(raw: unknown): BuddyChange[] {
  if (!Array.isArray(raw)) return []
  const changes: BuddyChange[] = []
  for (const item of raw) {
    const value = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    if ((value.scope === 'DAY' || value.scope === 'REFLECTION') && typeof value.date === 'string' && value.date !== '') {
      changes.push({ scope: value.scope, date: value.date })
    } else if (value.scope === 'ROUTINE' && typeof value.routineType === 'string' && ROUTINE_TYPES.includes(value.routineType)) {
      changes.push({ scope: 'ROUTINE', routineType: value.routineType as 'DAILY' | 'WEEKEND' })
    } else if (value.scope === 'TODO') {
      changes.push({ scope: 'TODO' })
    }
  }
  return changes
}

function parseTodoDeletion(raw: unknown): TodoDeletion[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    const value = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
    return typeof value.id === 'string' && value.id && typeof value.title === 'string' ? [{ id: value.id, title: value.title }] : []
  })
}

function optionalText(raw: unknown): string | null | undefined {
  if (raw === null || raw === undefined) return null
  return typeof raw === 'string' ? raw : undefined
}

export function parseGoalProposal(raw: unknown): GoalProposal | null {
  if (!raw || typeof raw !== 'object') return null
  const value = raw as Record<string, unknown>
  const action = value.action
  if (action !== 'ADD' && action !== 'UPDATE') return null
  if (typeof value.goal !== 'string' || value.goal.trim() === '') return null
  const howToHelp = optionalText(value.howToHelp)
  if (howToHelp === undefined) return null

  if (action === 'ADD') {
    return { action, goalId: null, goal: value.goal, howToHelp, current: null }
  }

  if (typeof value.goalId !== 'string' || value.goalId === '') return null
  const current = value.current && typeof value.current === 'object' ? (value.current as Record<string, unknown>) : null
  const currentHelp = optionalText(current?.howToHelp)
  if (!current || typeof current.goal !== 'string' || currentHelp === undefined) return null
  return { action, goalId: value.goalId, goal: value.goal, howToHelp, current: { goal: current.goal, howToHelp: currentHelp } }
}
