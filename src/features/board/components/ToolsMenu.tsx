import { useState, type MouseEvent, type ReactNode } from 'react'
import { MoreIcon, PlusIcon, ResetIcon } from '../../../components/icons/index.ts'
import { MOBILE_QUERY } from '../../../components/layout/useSidebar.ts'
import MenuButton from '../../../components/MenuButton.tsx'
import PhoneCard from '../../../components/PhoneCard.tsx'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import type { BoardHistory } from '../types/board.ts'
import boxStyles from './BoardToolbar.module.css'
import { HistoryButtons, ZoomControls } from './toolControls.tsx'
import styles from './ToolsMenu.module.css'

type ToolsMenuProps = {
  history?: BoardHistory
  showZoom: boolean
  onAddTask?: () => void
  /** Page items: plain buttons. */
  pageActions?: ReactNode
  onResetDay?: () => void
  resetDisabled: boolean
}

/**
 * The "More" button of the tools box: one list of actions, in a menu on wide screens and a floating card on phones.
 * On wide screens undo, redo and zoom are in the list only while the box is too narrow to show them.
 */
function ToolsMenu({ history, showZoom, onAddTask, pageActions, onResetDay, resetDisabled }: ToolsMenuProps) {
  const isPhone = useMediaQuery(MOBILE_QUERY)
  const [isCardOpen, setIsCardOpen] = useState(false)
  // The guided tour's "add a task" step points here (`data-tour`).
  const tourId = onAddTask ? 'add-task' : undefined
  const narrowOnly = isPhone ? undefined : styles.narrowOnly

  const items = (
    <>
      {history ? <HistoryButtons history={history} withText className={narrowOnly} /> : null}
      {showZoom ? (
        <div className={[styles.zoomRow, narrowOnly].filter(Boolean).join(' ')} role="group" aria-label="Zoom" data-keep-open="">
          <ZoomControls />
        </div>
      ) : null}
      {onAddTask ? (
        <button type="button" onClick={onAddTask}>
          <PlusIcon size={20} />
          Add a task
        </button>
      ) : null}
      {pageActions}
      {onResetDay ? (
        <>
          {isPhone ? <hr className={styles.line} /> : null}
          <button type="button" data-tone="danger" onClick={onResetDay} disabled={resetDisabled}>
            <ResetIcon size={20} />
            Reset day
          </button>
        </>
      ) : null}
    </>
  )

  if (!isPhone) {
    return (
      <MenuButton label="More" content={<MoreIcon size={20} />} align="end" className={boxStyles.tool} tourId={tourId}>
        {items}
      </MenuButton>
    )
  }

  const closeAfterAction = (event: MouseEvent) => {
    const target = event.target as Element
    if (target.closest('button') && !target.closest('[data-keep-open]')) setIsCardOpen(false)
  }

  return (
    <>
      <button
        type="button"
        className={boxStyles.tool}
        aria-label="More"
        aria-haspopup="dialog"
        aria-expanded={isCardOpen}
        data-tour={tourId}
        onClick={() => setIsCardOpen(true)}
      >
        <MoreIcon size={20} />
      </button>
      <PhoneCard isOpen={isCardOpen} onClose={() => setIsCardOpen(false)} label="More for this day">
        <div className={styles.card} onClick={closeAfterAction}>
          {items}
        </div>
      </PhoneCard>
    </>
  )
}

export default ToolsMenu
