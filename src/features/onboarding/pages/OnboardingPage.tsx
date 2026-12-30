import { useState } from 'react'
import { ApiError } from '../../../lib/api.ts'
import { completeOnboarding } from '../api/completeOnboarding.ts'
import DefaultRoutineEditor from '../../default-routine/components/DefaultRoutineEditor.tsx'
import BuddyChat from '../../buddy-chat/components/BuddyChat.tsx'
import BuddyHeader from '../../buddy-chat/components/BuddyHeader.tsx'
import { BuddyFace, MilosLogo } from '../../../components/icons/index.ts'
import { goalProposalRenderer } from '../../personal-target/components/renderGoalProposal.tsx'
import { useWalkthrough } from '../../walkthrough/hooks/useWalkthrough.ts'
import IntroSlides from '../../walkthrough/components/IntroSlides.tsx'
import GuidedTour from '../../walkthrough/components/GuidedTour.tsx'
import HowItWorksButton from '../../walkthrough/components/HowItWorksButton.tsx'
import type { SetupView } from '../../walkthrough/types/walkthrough.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import type { AuthUser } from '../../../context/AuthContext.ts'
import styles from './OnboardingPage.module.css'

const renderProposal = goalProposalRenderer()

const BUDDY_GREETING =
  'Hi! I\'m Buddy. Tell me about your day, like "I wake up at 7:00 and work 9 to 5", and I\'ll build the routine. Or tap an empty time to add a task yourself.'

type OnboardingPageProps = {
  user: AuthUser
  onComplete: () => void
}

function OnboardingPage({ user, onComplete }: OnboardingPageProps) {
  const [isCompleting, setIsCompleting] = useState(false)
  const [completeError, setCompleteError] = useState<string | null>(null)
  const [mobileView, setMobileView] = useState<SetupView>('board')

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

  // Opens on every visit while onboarding is unfinished: App.tsx routes those users here (spec FR-001).
  const walkthrough = useWalkthrough({ autoOpen: 'onboarding' })

  return (
    <DefaultRoutineEditor
      userId={user?.id}
      className={styles.page}
      mobileView={mobileView}
      renderHeader={(switcher) => (
        <header className={styles.header}>
          <div className={styles.brand}>
            <MilosLogo size={32} />
            <span className={styles.name}>Milos</span>
          </div>
          <div className={styles.help}>
            <HowItWorksButton onClick={() => walkthrough.open('onboarding')} />
            <ThemeControl variant="compact" />
          </div>
          <div className={styles.actions}>
            {switcher}
            <button type="button" className={`ui-btn ui-btn-primary ${styles.ready}`} onClick={handleComplete} data-tour="finish">
              {isCompleting ? 'Saving...' : 'Ready to roll'}
            </button>
          </div>
        </header>
      )}
      banner={
        completeError ? (
          <div className="ob-banner-wrap">
            <div className="alert alert-error" role="alert">
              <span>{completeError}</span>
            </div>
          </div>
        ) : null
      }
      renderAside={() =>
        user?.id ? (
          <aside className={styles.buddy} aria-label="Buddy" data-tour="routine-buddy">
            <BuddyHeader />
            <BuddyChat userId={user.id} greeting={BUDDY_GREETING} renderProposal={renderProposal} />
          </aside>
        ) : null
      }
    >
      <footer className={styles.account}>Planning for {user?.email || 'your account'}</footer>

      <div className={styles.views}>
        <div className="ui-segmented" role="group" aria-label="Setup view">
          <button type="button" className="ui-segmented-btn" aria-pressed={mobileView === 'board'} onClick={() => setMobileView('board')}>
            Schedule
          </button>
          <button type="button" className={`ui-segmented-btn ${styles.viewBuddy}`} aria-pressed={mobileView === 'chat'} onClick={() => setMobileView('chat')}>
            <BuddyFace size={20} />
            Buddy
          </button>
        </div>
      </div>

      <IntroSlides state={walkthrough.state} dispatch={walkthrough.dispatch} />
      <GuidedTour
        state={walkthrough.state}
        dispatch={walkthrough.dispatch}
        mobileView={mobileView}
        onMobileViewChange={setMobileView}
      />
    </DefaultRoutineEditor>
  )
}

export default OnboardingPage
