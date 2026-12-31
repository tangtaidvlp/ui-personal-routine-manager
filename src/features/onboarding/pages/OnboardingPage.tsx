import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { completeOnboarding } from '../api/completeOnboarding.ts'
import DefaultRoutineEditor from '../../default-routine/components/DefaultRoutineEditor.tsx'
import BuddyChat from '../../buddy-chat/components/BuddyChat.tsx'
import BuddyHeader from '../../buddy-chat/components/BuddyHeader.tsx'
import { BuddyFace, CalendarIcon } from '../../../components/icons/index.ts'
import { MOBILE_QUERY } from '../../../components/layout/useSidebar.ts'
import { useMediaQuery } from '../../../hooks/useMediaQuery.ts'
import { goalProposalRenderer } from '../../personal-target/components/renderGoalProposal.tsx'
import SetupSteps from '../components/SetupSteps.tsx'
import type { SetupStep } from '../content/setupSteps.ts'
import type { AuthUser } from '../../../context/AuthContext.ts'
import styles from './OnboardingPage.module.css'

const renderProposal = goalProposalRenderer()

const BUDDY_GREETING = ["Hi! I'm Buddy", "Tell me about your day. I'll set it up and bring it back every day"]
const BUDDY_SUGGESTION = 'I wake up at 7:00 and work 9 to 5'
/** The steps are a side panel from here up: three panels need the width. */
const PANEL_QUERY = '(min-width: 1200px)'

type OnboardingPageProps = {
  user: AuthUser
  onComplete: () => void
}

function OnboardingPage({ user, onComplete }: OnboardingPageProps) {
  const [isCompleting, setIsCompleting] = useState(false)
  const [completeError, setCompleteError] = useState<string | null>(null)
  const [step, setStep] = useState<SetupStep | null>(1)
  const letsGoRef = useRef<HTMLButtonElement>(null)
  const [mobileView, setMobileView] = useState<'board' | 'chat'>('board')
  const isPanel = useMediaQuery(PANEL_QUERY)
  const isPhone = useMediaQuery(MOBILE_QUERY)

  // Steps 1 and 2 keep one part bright: the board, then Buddy. A phone shows that part and dims only the bottom row.
  const isGuiding = step === 1 || step === 2
  const hasDimLayer = isGuiding && !isPhone

  // The guiding is over: "Got it" is gone, so focus goes on to what is left to press.
  useEffect(() => {
    if (step === null) letsGoRef.current?.focus()
  }, [step])

  const goToStep = (nextStep: SetupStep | null) => {
    setStep(nextStep)
    setMobileView(nextStep === 2 ? 'chat' : 'board')
  }

  const handleComplete = async () => {
    if (!user?.id) {
      setCompleteError('Unable to complete onboarding because user information is missing.')
      return
    }

    setIsCompleting(true)
    setCompleteError(null)

    try {
      await completeOnboarding(user.id)
      onComplete()
    } catch (error) {
      if (error instanceof ApiError && error.status === 500) {
        setCompleteError('Could not complete onboarding for this user (server returned 500).')
      } else if (error instanceof ApiError) {
        setCompleteError(error.message)
      } else {
        setCompleteError('Failed to complete onboarding. Please try again.')
      }
    } finally {
      setIsCompleting(false)
    }
  }

  const viewSwitch = (
    <div className="ui-segmented" role="group" aria-label="Setup view">
      <button type="button" className={`ui-segmented-btn ${styles.view}`} aria-pressed={mobileView === 'board'} onClick={() => setMobileView('board')}>
        <CalendarIcon size={18} />
        Schedule
      </button>
      <button type="button" className={`ui-segmented-btn ${styles.view}`} aria-pressed={mobileView === 'chat'} onClick={() => setMobileView('chat')}>
        <BuddyFace size={24} />
        Buddy
      </button>
    </div>
  )

  return (
    <DefaultRoutineEditor
      userId={user?.id}
      className={[styles.page, hasDimLayer && styles.guiding, hasDimLayer && (step === 1 ? styles.onBoard : styles.onBuddy)]
        .filter(Boolean)
        .join(' ')}
      mobileView={mobileView}
      isBoardInert={hasDimLayer && step === 2}
      isToolbarDimmed={isPhone && isGuiding}
      toolbarStart={isPhone ? viewSwitch : null}
      header={
        <div className={styles.steps}>
          <SetupSteps step={step} isPanel={isPanel} onStepChange={goToStep} />
        </div>
      }
      cardHeader={
        <header className={styles.cardHeader}>
          <div>
            <h2 className={styles.cardTitle}>Daily routine</h2>
            {isPhone ? null : <p className={styles.cardNote}>Buddy brings this back every day</p>}
          </div>
          <button ref={letsGoRef} type="button" className="ui-btn ui-btn-primary" onClick={handleComplete}>
            {isCompleting ? 'Saving...' : "Let's go"}
          </button>
        </header>
      }
      banner={
        completeError ? (
          <div className="ob-banner-wrap">
            <div className="alert alert-error" role="alert">
              <span>{completeError}</span>
            </div>
          </div>
        ) : null
      }
      aside={
        user?.id ? (
          <aside className={styles.buddy} aria-label="Buddy" inert={hasDimLayer && step === 1}>
            {isPhone ? null : <BuddyHeader />}
            <BuddyChat userId={user.id} greeting={BUDDY_GREETING} suggestion={BUDDY_SUGGESTION} renderProposal={renderProposal} />
            {isPhone ? (
              <div className={styles.viewRow} inert={isGuiding} data-dimmed={isGuiding || undefined}>
                {viewSwitch}
              </div>
            ) : null}
          </aside>
        ) : null
      }
    >
      {hasDimLayer ? <div className={styles.dim} aria-hidden="true" onClick={() => goToStep(step === 1 ? 2 : 3)} /> : null}
    </DefaultRoutineEditor>
  )
}

export default OnboardingPage
