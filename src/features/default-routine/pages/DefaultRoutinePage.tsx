import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import DefaultRoutineEditor from '../components/DefaultRoutineEditor.tsx'
import BoardViewSwitch from '../../radial-view/components/BoardViewSwitch.tsx'
import { useDevicePreference } from '../../../hooks/useDevicePreference.ts'
import { BOARD_VIEW_KEY, BOARD_VIEWS } from '../../../lib/devicePreference.ts'
import styles from './DefaultRoutinePage.module.css'

/**
 * Edit the daily routine after onboarding (US2, FR-012). Buddy is the app-wide
 * panel in the shell, told which routine is on screen. No "complete onboarding" step (FR-013).
 */
function DefaultRoutinePage() {
  const { user, isMobile } = useShellContext()
  const [boardView, setBoardView] = useDevicePreference(BOARD_VIEW_KEY, BOARD_VIEWS, 'vertical')

  if (!user?.id) return null

  // As on Today: Timeline/Circle is in the header on wide screens, in the tools row on phones.
  const viewSwitch = <BoardViewSwitch value={boardView} onChange={setBoardView} />

  return (
    <DefaultRoutineEditor
      userId={user.id}
      className={styles.page}
      view={boardView}
      toolbarStart={isMobile ? viewSwitch : null}
      header={
        <PageHeader actions={isMobile ? null : viewSwitch}>
          <h1>Default routine</h1>
        </PageHeader>
      }
    />
  )
}

export default DefaultRoutinePage
