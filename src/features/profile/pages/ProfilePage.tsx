import { useEffect, useState } from 'react'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import ThemeControl from '../../../components/ThemeControl.tsx'
import { MinusIcon, PlusIcon } from '../../../components/icons/index.ts'
import { setMorningCheckIn, setShowBuddyNoticed, useBoardZoom, useUserSettings } from '../../settings/hooks/useUserSettings.ts'
import { fetchUserProfile } from '../api/profile.ts'
import { FREE_PLAN, type UserProfile } from '../types/profile.ts'
import Switch from '../../../components/Switch.tsx'
import PageSection from '../../../components/PageSection.tsx'
import { DefaultAvatar } from '../../../components/icons/index.ts'
import styles from './ProfilePage.module.css'

type LoadState = { status: 'loading' } | { status: 'ready'; profile: UserProfile } | { status: 'error' }

/**
 * Profile: account details, plan, preferences and sign-out (specs/F006 US2,
 * contracts/ui-profile-settings.md "ProfilePage layout").
 */
function ProfilePage() {
  const { user, onLogout } = useShellContext()
  const userId = user?.id
  const [load, setLoad] = useState<LoadState>({ status: 'loading' })
  const zoom = useBoardZoom()
  const { showBuddyNoticed, morningCheckIn } = useUserSettings()

  useEffect(() => {
    if (!userId) {
      setLoad({ status: 'error' })
      return
    }
    let active = true
    setLoad({ status: 'loading' })
    fetchUserProfile(userId)
      .then((profile) => active && setLoad({ status: 'ready', profile }))
      .catch(() => active && setLoad({ status: 'error' }))
    return () => {
      active = false
    }
  }, [userId])

  const profile = load.status === 'ready' ? load.profile : null
  // Display name = username, else email (FR-003); fall back to what sign-in already told us.
  const displayName = profile?.username || profile?.email || user?.name || user?.email || 'You'
  const email = profile?.email || user?.email || ''
  const plan = profile?.plan ?? FREE_PLAN
  const isLoading = load.status === 'loading' && !user

  return (
    <>
      <PageHeader>
        <h1>Profile</h1>
      </PageHeader>
      <div className={styles.page}>
        <div className={styles.content}>
          <PageSection title="Account">
            <div className={styles.account} aria-busy={isLoading || undefined}>
              <DefaultAvatar size={48} />
              <div className={styles.identity}>
                <p className={styles.name}>{displayName}</p>
                {email !== displayName ? <p className={styles.email}>{email}</p> : null}
              </div>
            </div>
            {load.status === 'error' ? <p className={styles.note}>Couldn&apos;t load all profile details.</p> : null}
          </PageSection>

          <PageSection title="Plan">
            <p className={styles.plan}>{plan.name}</p>
          </PageSection>

          <PageSection title="Preferences">
            <div className={styles.rows}>
              <div className={styles.row}>
                <span>Theme</span>
                <ThemeControl variant="full" />
              </div>
              <div className={styles.row}>
                <span id="profile-zoom-label">Board zoom</span>
                <div className={styles.zoom} role="group" aria-labelledby="profile-zoom-label">
                  <button type="button" className={`ui-icon-btn is-plain ${styles.zoomButton}`} onClick={zoom.zoomOut} disabled={!zoom.canZoomOut} aria-label="Zoom out" title="Zoom out">
                    <MinusIcon size={16} />
                  </button>
                  <span className={styles.zoomValue}>{Math.round(zoom.zoom * 100)}%</span>
                  <button type="button" className={`ui-icon-btn is-plain ${styles.zoomButton}`} onClick={zoom.zoomIn} disabled={!zoom.canZoomIn} aria-label="Zoom in" title="Zoom in">
                    <PlusIcon size={16} />
                  </button>
                </div>
              </div>
              <div className={styles.row}>
                <label htmlFor="profile-noticed-switch">Show &quot;What Buddy noticed&quot;</label>
                <Switch
                  id="profile-noticed-switch"
                  checked={showBuddyNoticed}
                  onChange={(event) => void setShowBuddyNoticed(event.target.checked)}
                />
              </div>
              <div className={styles.row}>
                <label htmlFor="profile-checkin-switch">Morning check-in</label>
                <Switch
                  id="profile-checkin-switch"
                  checked={morningCheckIn}
                  onChange={(event) => void setMorningCheckIn(event.target.checked)}
                />
              </div>
            </div>
          </PageSection>

          <button type="button" className={`ui-btn ${styles.signOut}`} onClick={onLogout}>
            Sign out
          </button>
        </div>
      </div>
    </>
  )
}

export default ProfilePage
