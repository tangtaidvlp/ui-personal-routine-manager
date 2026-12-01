import { useEffect, useRef } from 'react'
import type { ChatHistoryMessage } from '../types/chatHistory.ts'
import { toChatItems, type ChatItem } from './chatHistory.ts'

type Listener = (message: ChatHistoryMessage) => void
const listeners = new Set<Listener>()

/** Tells the open Buddy chat about a message Buddy posted on its own (the morning check-in, F023). */
export function publishBuddyMessage(message: ChatHistoryMessage): void {
  for (const listener of [...listeners]) listener(message)
}

export function subscribeBuddyMessages(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Runs `handler` for every published message while the component is mounted. */
export function useBuddyMessages(handler: Listener): void {
  const handlerRef = useRef(handler)
  handlerRef.current = handler
  useEffect(() => subscribeBuddyMessages((message) => handlerRef.current(message)), [])
}

/** Adds the stored message unless its seq is already in the thread; keeps seq order. */
export function appendIfNew(thread: ChatItem[], message: ChatHistoryMessage): ChatItem[] {
  if (thread.some((item) => item.seq === message.seq)) return thread
  const [item] = toChatItems([message])
  const later = thread.findIndex((existing) => existing.seq !== undefined && existing.seq > message.seq)
  return later === -1 ? [...thread, item] : [...thread.slice(0, later), item, ...thread.slice(later)]
}
