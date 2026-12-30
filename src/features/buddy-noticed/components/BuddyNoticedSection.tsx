import { useEffect, useState } from 'react'
import ConfirmDialog from '../../../components/ConfirmDialog.tsx'
import PageSection from '../../../components/PageSection.tsx'
import { clearAllNoticedItems, clearNoticedItem, fetchNoticedItems } from '../api/noticedItems.ts'
import type { NoticedItem } from '../types/noticedItem.ts'
import { formatNoticedOn } from '../utils/noticedItems.ts'
import styles from './BuddyNoticedSection.module.css'

type LoadStatus = 'loading' | 'ready' | 'error'

/** "What Buddy noticed": patterns Buddy found in the last week, each one clearable (specs/F021 US3). */
function BuddyNoticedSection({ userId }: { userId: string }) {
  const [items, setItems] = useState<NoticedItem[]>([])
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [reloadCount, setReloadCount] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [confirmingAll, setConfirmingAll] = useState(false)
  const [isClearingAll, setIsClearingAll] = useState(false)

  useEffect(() => {
    let active = true
    setStatus('loading')
    fetchNoticedItems(userId)
      .then((list) => {
        if (!active) return
        setItems(list)
        setStatus('ready')
      })
      .catch(() => active && setStatus('error'))
    return () => {
      active = false
    }
  }, [userId, reloadCount])

  // Optimistic: the item goes at once; a failed call puts it back in its place with a message.
  const handleClear = async (item: NoticedItem) => {
    const before = items
    setError(null)
    setItems((current) => current.filter((other) => other.id !== item.id))
    try {
      await clearNoticedItem(userId, item.id)
    } catch {
      setItems(before)
      setError("Couldn't clear that. Please try again.")
    }
  }

  const handleClearAll = async () => {
    const before = items
    setError(null)
    setIsClearingAll(true)
    setItems([])
    setConfirmingAll(false)
    try {
      await clearAllNoticedItems(userId)
    } catch {
      setItems(before)
      setError("Couldn't clear them. Please try again.")
    }
    setIsClearingAll(false)
  }

  return (
    <PageSection
      title="What Buddy noticed"
      action={
        status === 'ready' && items.length > 0 ? (
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setConfirmingAll(true)}>
            Clear all
          </button>
        ) : null
      }
    >
      {status === 'loading' ? (
        <p className={styles.note} role="status">
          Loading…
        </p>
      ) : null}

      {status === 'error' ? (
        <div className={styles.loadError} role="alert">
          <span>Couldn&apos;t load what Buddy noticed.</span>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setReloadCount((n) => n + 1)}>
            Retry
          </button>
        </div>
      ) : null}

      {status === 'ready' && items.length === 0 ? (
        <p className={styles.note}>Nothing noticed yet. Buddy looks at your last week once a day.</p>
      ) : null}

      {status === 'ready' && items.length > 0 ? (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={styles.row}>
              <div className={styles.text}>
                <div>{item.text}</div>
                <div className={styles.date}>{formatNoticedOn(item.noticedOn)}</div>
              </div>
              <button type="button" className={`ui-btn ${styles.clear}`} onClick={() => void handleClear(item)} aria-label={`Clear: ${item.text}`}>
                Clear
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}

      <ConfirmDialog
        isOpen={confirmingAll}
        message="Clear everything Buddy noticed?"
        confirmLabel="Clear all"
        loadingLabel="Clearing..."
        isLoading={isClearingAll}
        onConfirm={() => void handleClearAll()}
        onCancel={() => setConfirmingAll(false)}
      />
    </PageSection>
  )
}

export default BuddyNoticedSection
