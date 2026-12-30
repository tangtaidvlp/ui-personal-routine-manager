import { useEffect, useId, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { SLIDES } from '../content/walkthroughContent.ts'
import { SLIDE_ICONS } from './icons.tsx'
import { useDialogFocus } from '../hooks/useDialogFocus.ts'
import { BuddyFace } from '../../../components/icons/index.ts'
import { SLIDE_COUNT, type SlideIndex, type WalkthroughEvent, type WalkthroughState } from '../types/walkthrough.ts'
import styles from './IntroSlides.module.css'

type IntroSlidesProps = {
  state: WalkthroughState
  dispatch: (event: WalkthroughEvent) => void
}

const SWIPE_MIN_PX = 50

/**
 * The 4 intro slides (spec US1, FR-003–FR-005; walkthrough-script.md Part 1).
 * Renders only while state.phase === 'slides'.
 */
function IntroSlides({ state, dispatch }: IntroSlidesProps) {
  const isOpen = state.phase === 'slides'
  const cardRef = useRef<HTMLDivElement>(null)
  const swipeStart = useRef<{ x: number; y: number } | null>(null)
  const titleId = useId()

  useDialogFocus(cardRef, isOpen)

  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch({ type: 'SKIP' })
      else if (event.key === 'ArrowRight') dispatch({ type: 'NEXT' })
      else if (event.key === 'ArrowLeft') dispatch({ type: 'BACK' })
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, dispatch])

  if (!isOpen) return null

  const { index, context } = state
  const slide = SLIDES[index]
  const Icon = slide.icon === 'buddy' ? null : SLIDE_ICONS[slide.icon]
  const isFirst = index === 0
  const isLast = index === SLIDE_COUNT - 1
  const inApp = context === 'app'

  const onPointerDown = (event: ReactPointerEvent) => {
    swipeStart.current = { x: event.clientX, y: event.clientY }
  }
  const onPointerUp = (event: ReactPointerEvent) => {
    const start = swipeStart.current
    swipeStart.current = null
    if (!start) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy)) {
      dispatch({ type: dx < 0 ? 'NEXT' : 'BACK' })
    }
  }

  return (
    <div className={styles.backdrop}>
      <div
        ref={cardRef}
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (swipeStart.current = null)}
      >
        <div className={styles.head}>
          {Icon ? (
            <div className={styles.iconTile} aria-hidden="true">
              <Icon size={22} />
            </div>
          ) : (
            <BuddyFace size={48} />
          )}
          <button type="button" className="ui-btn ui-btn-ghost" onClick={() => dispatch({ type: 'SKIP' })}>
            Skip
          </button>
        </div>

        <p className={styles.eyebrow}>{slide.label}</p>
        <h2 id={titleId} className={styles.title}>
          {slide.title}
        </h2>
        <p className={styles.body}>{slide.body}</p>

        {slide.callout && (
          <div className={styles.callout}>
            <p className={styles.calloutHeading}>{slide.callout.heading}</p>
            <p className={styles.calloutText}>{slide.callout.text}</p>
          </div>
        )}

        <div className={styles.footer}>
          <div className={styles.footerStart}>
            {!isFirst && (
              <button type="button" className="ui-btn ui-btn-ghost" onClick={() => dispatch({ type: 'BACK' })}>
                Back
              </button>
            )}
          </div>

          <div className={styles.dots} role="group" aria-label="Slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={styles.dot}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => dispatch({ type: 'JUMP', index: i as SlideIndex })}
              />
            ))}
          </div>

          <div className={styles.footerEnd}>
            {!isLast && (
              <button type="button" className="ui-btn ui-btn-primary" onClick={() => dispatch({ type: 'NEXT' })}>
                Next
              </button>
            )}
            {isLast && !inApp && (
              <button type="button" className="ui-btn ui-btn-ghost" onClick={() => dispatch({ type: 'SKIP' })}>
                I&rsquo;ll explore myself
              </button>
            )}
            {isLast && (
              <button type="button" className="ui-btn ui-btn-primary" onClick={() => dispatch({ type: 'START_TOUR' })}>
                {inApp ? 'Close' : 'Show me around'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default IntroSlides
