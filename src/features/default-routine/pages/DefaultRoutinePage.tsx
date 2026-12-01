import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import DefaultRoutineEditor from '../components/DefaultRoutineEditor.tsx'
import BoardViewSwitch from '../../radial-view/components/BoardViewSwitch.tsx'
import { useDevicePreference } from '../../../hooks/useDevicePreference.ts'
import { BOARD_VIEW_KEY, BOARD_VIEWS } from '../../../lib/devicePreference.ts'

/**
 * Edit the Weekday/Weekend default routines after onboarding (US2, FR-012). Buddy is the app-wide
 * panel in the shell, told which routine is on screen. No "complete onboarding" step (FR-013).
 */
function DefaultRoutinePage() {
  const { user } = useShellContext()
  const [boardView, setBoardView] = useDevicePreference(BOARD_VIEW_KEY, BOARD_VIEWS, 'vertical')

  if (!user?.id) return null

  return (
    <DefaultRoutineEditor
      userId={user.id}
      className="drt-page"
      view={boardView}
      renderHeader={(switcher) => (
        <PageHeader
          actions={
            <div className="drt-header-actions">
              <BoardViewSwitch value={boardView} onChange={setBoardView} />
              {switcher}
            </div>
          }
        >
          <h1>Default routine</h1>
        </PageHeader>
      )}
    />
  )
}

export default DefaultRoutinePage
