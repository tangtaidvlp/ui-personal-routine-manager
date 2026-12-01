import { useEffect, useRef, useState } from 'react'
import { XIcon } from '../../../components/icons/index.ts'

const HIDE_AFTER_MS = 5000

type BoardNoticeProps = {
  /** null = nothing shown (the live region stays in the page). */
  message: string | null
  tone: 'error' | 'info'
  /** Where on the screen it shows; default `bottom`. */
  placement?: 'bottom' | 'center'
  /** `strong` = white text on the accent colour. Default is the plain surface look. */
  variant?: 'default' | 'strong'
  /** Opt-in: dismiss after this long without hover or focus inside; the timer restarts when that ends. */
  autoHideMs?: number
  onDismiss: () => void
}

/** A message for the board: errors (`role="alert"`) and hints (`role="status"`), gone after 5 s (T002 R7). */
function BoardNotice({ message, tone, placement = 'bottom', variant = 'default', autoHideMs, onDismiss }: BoardNoticeProps) {
  const dismissRef = useRef(onDismiss)
  dismissRef.current = onDismiss
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const engaged = hovered || focused

  // The default notices keep their fixed 5 s timer; `autoHideMs` notices pause while engaged.
  useEffect(() => {
    if (message === null || (autoHideMs !== undefined && engaged)) return
    const timer = setTimeout(() => dismissRef.current(), autoHideMs ?? HIDE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [message, autoHideMs, engaged])

  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className="ui-notice-region" data-placement={placement}>
      {message !== null ? (
        <div
          className="ui-notice"
          data-variant={variant === 'strong' ? 'strong' : undefined}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        >
          <span>{message}</span>
          <button type="button" className="ui-icon-btn is-plain" aria-label="Dismiss" onClick={onDismiss}>
            <XIcon size={16} />
          </button>
        </div>
      ) : null}
    </div>
  )
}

export default BoardNotice
