import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import styles from './MenuButton.module.css'

type MenuButtonProps = {
  /** Accessible name of the button. */
  label: string
  /** What the button shows. */
  content: ReactNode
  className?: string
  /** Marks the button when the current page is one of the menu's items. */
  isCurrent?: boolean
  placement?: 'up' | 'down'
  /** Which edge of the button the panel lines up with. */
  align?: 'start' | 'end'
  /** Default 200px; `wide` for a panel holding a control, `fit` for one as wide as its items. */
  panelWidth?: 'wide' | 'fit'
  /** `data-tour` anchor for the guided tour, on the button. */
  tourId?: string
  /** The items: plain buttons and links. Those inside `[data-keep-open]` leave the panel open. */
  children: ReactNode
}

/**
 * A button that discloses a small floating panel of actions. Closes on Escape (focus returns to the button),
 * a pointer down outside, or picking an item (focus returns to the button).
 */
function MenuButton({ label, content, className, isCurrent, placement = 'down', align = 'start', panelWidth, tourId, children }: MenuButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [isOpen])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen || event.key !== 'Escape') return
    event.stopPropagation()
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  const handlePanelClick = (event: MouseEvent<HTMLDivElement>) => {
    const target = event.target as Element
    if (!target.closest('a, button') || target.closest('[data-keep-open]')) return
    setIsOpen(false)
    // The item goes away with the panel; a dialog it opened hands focus back to whatever has it now.
    buttonRef.current?.focus()
  }

  return (
    <div ref={wrapperRef} className={styles.wrapper} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className={className}
        aria-label={label}
        data-tour={tourId}
        aria-current={isCurrent || undefined}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={(event) => {
          // Safari doesn't focus a clicked button, and Escape is only heard from inside the menu.
          event.currentTarget.focus()
          setIsOpen((open) => !open)
        }}
      >
        {content}
      </button>
      {isOpen ? (
        <div id={panelId} className={styles.panel} data-placement={placement} data-align={align} data-width={panelWidth} onClick={handlePanelClick}>
          {children}
        </div>
      ) : null}
    </div>
  )
}

export default MenuButton
