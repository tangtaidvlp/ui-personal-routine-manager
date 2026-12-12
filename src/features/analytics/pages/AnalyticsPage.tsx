import { useEffect, useState } from 'react'
import PageHeader from '../../../components/layout/PageHeader.tsx'
import { useShellContext } from '../../../components/layout/shellContext.ts'
import BuddyNoticedSection from '../../buddy-noticed/components/BuddyNoticedSection.tsx'
import { useUserSettings } from '../../settings/hooks/useUserSettings.ts'
import { parseDateInputValue } from '../../daily/utils/dateInput.ts'
import { fetchAnalytics } from '../api/analytics.ts'
import styles from '../components/Analytics.module.css'
import CategoryTime from '../components/CategoryTime.tsx'
import DayBars from '../components/DayBars.tsx'
import Highlights from '../components/Highlights.tsx'
import StatCards from '../components/StatCards.tsx'
import type { Analytics, AnalyticsRange } from '../types/analytics.ts'

const RANGES: AnalyticsRange[] = [7, 30]
const shortDate = (date: string) => parseDateInputValue(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** Usage analytics: how the last 7 or 30 finished days went (specs/F025). */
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

  return (
    <>
      <PageHeader>
        <h1>Analytics</h1>
      </PageHeader>
      <div className={styles.page}>
        <div className={styles.titleRow}>
          <p className={styles.subtitle}>
            {data ? `Last ${days} finished days · ${shortDate(data.from)} – ${shortDate(data.to)}` : `Last ${days} finished days`}
          </p>
          <div className="ui-segmented" role="group" aria-label="Range">
            {RANGES.map((range) => (
              <button key={range} type="button" className={`ui-segmented-btn${days === range ? ' active' : ''}`} aria-pressed={days === range} onClick={() => setDays(range)}>
                {range} days
              </button>
            ))}
          </div>
        </div>

        {failed ? <p role="alert">Couldn&apos;t load your analytics. Try again later.</p> : null}
        {!data && !failed ? <p className={styles.muted}>Loading…</p> : null}
        {data && data.finishedDays === 0 ? <p>No finished days yet. Check back tomorrow.</p> : null}
        {data && data.finishedDays > 0 ? (
          <>
            {data.appUseDays * 2 < data.finishedDays ? (
              <p className={styles.note}>
                You used the app on {data.appUseDays} of {data.finishedDays} days. These figures show how you used the app and may not match your real days.
              </p>
            ) : null}
            {data.finishedDays < days ? <p className={styles.muted}>Based on {data.finishedDays} finished days</p> : null}
            <StatCards data={data} days={days} />
            <DayBars days={data.days} />
            <Highlights data={data} />
            <CategoryTime totals={data.categoryTotals ?? []} days={data.days} />
          </>
        ) : null}

        {/* No fetch while the setting is off or still loading. */}
        {userId && showBuddyNoticed && settingsStatus !== 'loading' ? <BuddyNoticedSection userId={userId} /> : null}
      </div>
    </>
  )
}

export default AnalyticsPage
