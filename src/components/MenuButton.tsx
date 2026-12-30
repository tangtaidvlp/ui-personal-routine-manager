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
  /** The items: plain buttons and links. */
  children: ReactNode
}

/**
 * A button that discloses a small floating panel of actions. Closes on Escape (focus returns to the button),
 * a pointer down outside, or picking an item.
 */
function MenuButton({ label, content, className, isCurrent, placement = 'down', align = 'start', children }: MenuButtonProps) {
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
    if ((event.target as Element).closest('a, button')) setIsOpen(false)
  }

  return (
    <div ref={wrapperRef} className={styles.wrapper} onKeyDown={handleKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        className={className}
        aria-label={label}
        aria-current={isCurrent || undefined}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={() => setIsOpen((open) => !open)}
      >
        {content}
      </button>
      {isOpen ? (
        <div id={panelId} className={styles.panel} data-placement={placement} data-align={align} onClick={handlePanelClick}>
          {children}
        </div>
      ) : null}
    </div>
  )
}

export default MenuButton
