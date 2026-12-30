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
  const { user, isMobile } = useShellContext()
  const [boardView, setBoardView] = useDevicePreference(BOARD_VIEW_KEY, BOARD_VIEWS, 'vertical')

  if (!user?.id) return null

  // Phones: Timeline/Circle sits in the tools row under the board; wide screens: in the header.
  const viewSwitch = <BoardViewSwitch value={boardView} onChange={setBoardView} />

  return (
    <DefaultRoutineEditor
      userId={user.id}
      className="drt-page"
      view={boardView}
      toolbarStart={isMobile ? viewSwitch : undefined}
      renderHeader={(switcher) => (
        <PageHeader
          actions={
            <div className="drt-header-actions">
              {isMobile ? null : viewSwitch}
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
