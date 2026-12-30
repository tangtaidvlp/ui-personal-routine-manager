import { useEffect, useState } from 'react'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import PageSection from '../../../components/PageSection.tsx'
import BuddyNoticedSection from '../../buddy-noticed/components/BuddyNoticedSection.tsx'
import { useUserSettings } from '../../settings/hooks/useUserSettings.ts'
import { fetchAnalytics } from '../api/analytics.ts'
import DayColumns from '../components/DayColumns.tsx'
import StoryList from '../components/StoryList.tsx'
import TimeSection from '../components/TimeSection.tsx'
import TrustBars from '../components/TrustBars.tsx'
import type { Analytics, AnalyticsRange } from '../types/analytics.ts'
import { analyticsStory } from '../utils/analyticsStory.ts'
import styles from './AnalyticsPage.module.css'

const RANGES: AnalyticsRange[] = [7, 30]

/** Usage analytics: how the last 7 or 30 finished days went (specs/F025, look and wording F040). */
function AnalyticsPage() {
  const { user } = useShellContext()
  const userId = user?.id
  const { status: settingsStatus, showBuddyNoticed } = useUserSettings()
  const [days, setDays] = useState<AnalyticsRange>(7)
  const [data, setData] = useState<Analytics | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!userId) return
    let active = true
    setFailed(false)
    setData(null)
    fetchAnalytics(userId, days)
      .then((next) => active && setData(next))
      .catch(() => active && setFailed(true))
    return () => {
      active = false
    }
  }, [userId, days])

  const story = data && data.finishedDays > 0 ? analyticsStory(data, days) : null
  const rangeSwitch = (
    <div className="ui-segmented" role="group" aria-label="Range">
      {RANGES.map((range) => (
        <button key={range} type="button" className={`ui-segmented-btn ${styles.range}`} aria-pressed={days === range} onClick={() => setDays(range)}>
          {range} days
        </button>
      ))}
    </div>
  )

  return (
    <>
      <PageHeader actions={rangeSwitch}>
        <h1>Analytics</h1>
      </PageHeader>
      <div className={styles.page}>
        {failed ? <p role="alert">Couldn&apos;t load your analytics. Try again later.</p> : null}
        {!data && !failed ? <p className={styles.note}>Loading…</p> : null}
        {data && data.finishedDays === 0 ? <p>No finished days yet. Check back tomorrow.</p> : null}
        {story ? (
          <>
            <PageSection title="A look at your time with me, buddy" note={story.trust.note}>
              <TrustBars bars={story.trust.bars} />
            </PageSection>
            {story.praise.rows.length > 0 ? (
              <PageSection title={<>Well done <span aria-hidden="true">👏</span></>} note={story.praise.note}>
                <StoryList rows={story.praise.rows} tone="praise" />
              </PageSection>
            ) : null}
            {story.issues.length > 0 ? (
              <PageSection title="Worth noting" note="Small things that would help.">
                <StoryList rows={story.issues} tone="note" />
              </PageSection>
            ) : null}
            <PageSection title={story.week.title} note={story.week.note}>
              <DayColumns columns={story.week.columns} partProps={() => ({ className: styles.done })} />
            </PageSection>
            {story.time ? <TimeSection time={story.time} /> : null}
          </>
        ) : null}

        {/* No fetch while the setting is off or still loading. */}
        {userId && showBuddyNoticed && settingsStatus !== 'loading' ? <BuddyNoticedSection userId={userId} /> : null}
      </div>
    </>
  )
}

export default AnalyticsPage
