import { useEffect, useRef } from 'react'
import type { BuddyChange } from '../types/buddyPage.ts'

type Listener = (changes: BuddyChange[]) => void
const listeners = new Set<Listener>()

/** Tells every subscribed page what a Buddy reply changed. An empty list publishes nothing. */
export function publishBuddyChanges(changes: BuddyChange[]): void {
  if (changes.length === 0) return
  for (const listener of [...listeners]) listener(changes)
}

export function subscribeBuddyChanges(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Runs `handler` for every published change list while the component is mounted. */
export function useBuddyChanges(handler: Listener): void {
  const handlerRef = useRef(handler)
  handlerRef.current = handler
  useEffect(() => subscribeBuddyChanges((changes) => handlerRef.current(changes)), [])
}

export const hasDay = (changes: BuddyChange[], date: string) =>
  changes.some((change) => change.scope === 'DAY' && change.date === date)

export const hasReflection = (changes: BuddyChange[], date: string) =>
  changes.some((change) => change.scope === 'REFLECTION' && change.date === date)

export const routineTypesIn = (changes: BuddyChange[]): Array<'DAILY' | 'WEEKEND'> => {
  const types = new Set<'DAILY' | 'WEEKEND'>()
  for (const change of changes) if (change.scope === 'ROUTINE') types.add(change.routineType)
  return [...types]
}

export const hasGoals = (changes: BuddyChange[]) => changes.some((change) => change.scope === 'GOALS')

/** A changed day can hold linked blocks, so to-do views reload on it too (F030). */
export const affectsTodos = (changes: BuddyChange[]) => changes.some((change) => change.scope === 'TODO' || change.scope === 'DAY')
