import type { BuddyChange } from './buddyPage.ts'

/** A goal Buddy suggests in chat; saved only when the user confirms (contracts/buddy-chat-goal-proposal.md). */
export type GoalProposal = {
  action: 'ADD' | 'UPDATE'
  /** Set for UPDATE. */
  goalId: string | null
  goal: string
  howToHelp: string | null
  /** UPDATE only: the goal as it is now. */
  current: { goal: string; howToHelp: string | null } | null
}

/** A to-do Buddy proposes to delete; nothing is deleted until the user confirms (F030). */
export type TodoDeletion = { id: string; title: string }

/** One Buddy chat reply, with an optional goal proposal, to-do deletion proposal and what it changed. */
export type BuddyReply = {
  reply: string
  goalProposal: GoalProposal | null
  changes: BuddyChange[]
  todoDeletion: TodoDeletion[]
}
