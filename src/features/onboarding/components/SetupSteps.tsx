import { useEffect, useRef } from 'react'
import { MilosLogo } from '../../../components/icons/index.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import { SETUP_STEPS, type SetupStep } from '../content/setupSteps.ts'
import styles from './SetupSteps.module.css'

type SetupStepsProps = {
  /** null: the guiding is over. The panel keeps the steps as plain text, the bar only the brand. */
  step: SetupStep | null
  /** The wide screens' left panel; else the bar on top. */
  isPanel: boolean
  onStepChange: (step: SetupStep | null) => void
}

/**
 * The setup screen's instructions (F045). Steps 1 and 2 have a Next button and, on the panel, dim everything
 * but the current step. In step 3 the panel's other steps go back and "Got it" ends the guiding.
 * A step change moves focus to the new step.
 */
function SetupSteps({ step, isPanel, onStepChange }: SetupStepsProps) {
  const currentRef = useRef<HTMLElement | null>(null)
  const focusedStepRef = useRef(step)
  const setCurrent = (element: HTMLElement | null) => {
    currentRef.current = element
  }
  // Only a change is read out, not the first load.
  useEffect(() => {
    if (focusedStepRef.current === step) return
    focusedStepRef.current = step
    currentRef.current?.focus()
  }, [step])

  const isGuiding = step === 1 || step === 2
  const next = () => onStepChange(step === 1 ? 2 : step === 2 ? 3 : null)
  const nextLabel = isGuiding ? 'Next' : 'Got it'
  const logo = (
    <span className={styles.logo}>
      <MilosLogo size={36} />
    </span>
  )

  if (!isPanel) {
    const current = step && SETUP_STEPS[step - 1]
    return (
      <section className={styles.bar} aria-label="Getting started">
        <div className={styles.brand}>
          {logo}
          {current ? <span className={styles.name}>Milos</span> : <h1 className={styles.name}>Milos</h1>}
          <ThemeControl variant="compact" />
        </div>
        {current ? (
          <>
            <div ref={setCurrent} className={styles.now} tabIndex={-1}>
              <span className={styles.number} data-step={step} aria-hidden="true">{step}</span>
              <div>
                <h1 className={styles.nowTitle}>{current.title}</h1>
                <p className={styles.nowText}>{current.text}</p>
              </div>
            </div>
            <div className={styles.progressRow}>
              <ol className={styles.progress} aria-label={`Step ${step} of ${SETUP_STEPS.length}`}>
                {SETUP_STEPS.map((item) => (
                  <li
                    key={item.step}
                    data-step={item.step}
                    data-reached={item.step <= step || undefined}
                    aria-current={item.step === step ? 'step' : undefined}
                  >
                    {item.brief}
                  </li>
                ))}
              </ol>
              <button type="button" className={`ui-btn ${styles.barNext}`} onClick={next}>
                {nextLabel}
              </button>
            </div>
          </>
        ) : null}
      </section>
    )
  }

  return (
    <section className={styles.panel} aria-label="Getting started">
      <div className={styles.intro} inert={isGuiding}>
        <div className={styles.brand}>
          {logo}
          <span className={styles.name}>Milos</span>
        </div>
        <h1 className={styles.heading}>Welcome to Milos</h1>
        <p className={styles.lead}>Your personal routine assistant.</p>
      </div>
      <ol className={styles.list}>
        {SETUP_STEPS.map((item) => {
          const isCurrent = item.step === step
          const content = (
            <>
              <span className={styles.number} data-step={item.step} aria-hidden="true">{item.step}</span>
              <span className={styles.words}>
                <span className={styles.title}>{item.title}</span>
                <span className={styles.text}>{item.text}</span>
                {isCurrent ? (
                  <button type="button" className={`ui-btn ui-btn-primary ${styles.next}`} onClick={next}>
                    {nextLabel}
                  </button>
                ) : null}
              </span>
            </>
          )
          return (
            <li
              key={item.step}
              ref={isCurrent ? setCurrent : undefined}
              className={isCurrent ? styles.current : undefined}
              aria-current={isCurrent ? 'step' : undefined}
              tabIndex={isCurrent ? -1 : undefined}
              inert={isGuiding && !isCurrent}
            >
              {isCurrent || step !== 3 ? (
                <div className={styles.item}>{content}</div>
              ) : (
                <button type="button" className={`${styles.item} ${styles.back}`} onClick={() => onStepChange(item.step)}>
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ol>
      <div className={styles.theme} inert={isGuiding}>
        <ThemeControl variant="compact" />
      </div>
    </section>
  )
}

export default SetupSteps
