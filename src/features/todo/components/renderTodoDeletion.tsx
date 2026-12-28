import TodoDeletionCard from './TodoDeletionCard.tsx'
import type { TodoDeletion } from '../../buddy-chat/types/buddyReply.ts'

/** The `renderTodoDeletion` prop for `BuddyChat`. */
export function todoDeletionRenderer() {
  return (todos: TodoDeletion[]) => <TodoDeletionCard todos={todos} />
}
