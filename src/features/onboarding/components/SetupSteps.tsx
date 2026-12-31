import { useEffect, useRef } from 'react'
import { MilosLogo } from '../../../components/icons/index.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import { SETUP_STEPS, type SetupStep } from '../content/setupSteps.ts'
import styles from './SetupSteps.module.css'

type SetupStepsProps = {
  step: SetupStep
  /** The wide screens' left panel; else the bar on top. */
  isPanel: boolean
  onStepChange: (step: SetupStep) => void
}

/**
 * The setup screen's instructions (F045). Steps 1 and 2 have a Next button and, on the panel, dim everything
 * but the current step; from step 3 the panel's steps go back. A step change moves focus to the new step.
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

  const isGuiding = step < 3
  const next = () => onStepChange(step === 1 ? 2 : 3)
  const logo = (
    <span className={styles.logo}>
      <MilosLogo size={36} />
    </span>
  )

  if (!isPanel) {
    const current = SETUP_STEPS[step - 1]
    return (
      <section className={styles.bar} aria-label="Getting started">
        <div className={styles.brand}>
          {logo}
          <span className={styles.name}>Milos</span>
          <ThemeControl variant="compact" />
        </div>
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
          {isGuiding ? (
            <button type="button" className={`ui-btn ${styles.barNext}`} onClick={next}>
              Next
            </button>
          ) : null}
        </div>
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
                {isCurrent && isGuiding ? (
                  <button type="button" className={`ui-btn ui-btn-primary ${styles.next}`} onClick={next}>
                    Next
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
              {isCurrent || isGuiding ? (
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
