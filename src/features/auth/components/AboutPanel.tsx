import { BuddyFace, CheckIcon } from '../../../components/icons/index.ts'
import styles from './AboutPanel.module.css'

/* A sample day, as drawn: fixed text, not the user's data. */

const USAGE = [
  { kind: 'done', share: 1.5 },
  { kind: 'meal', share: 2.5 },
  { kind: 'work', share: 4 },
  { kind: 'study', share: 1.25 },
  { kind: 'free', share: 7 },
]

type Tone = 'green' | 'orange' | 'focus' | 'plain' | 'pink' | 'purple' | 'blue'

const TASKS: ReadonlyArray<{ title: string; time: string; tone: Tone; isDone?: boolean }> = [
  { title: 'Wake up and stretch', time: '07:00 to 07:30', tone: 'green', isDone: true },
  { title: 'Breakfast', time: '07:30 to 08:00', tone: 'orange', isDone: true },
  { title: 'Deep work', time: '09:00 to 11:00', tone: 'focus' },
  { title: 'Lunch and a walk', time: '12:00 to 13:00', tone: 'plain' },
  { title: 'Reading', time: '14:00 to 14:45', tone: 'pink' },
  { title: 'Study English', time: '15:00 to 16:00', tone: 'purple' },
  { title: 'Workout', time: '17:30 to 18:30', tone: 'green' },
  { title: 'Dinner', time: '19:00 to 20:00', tone: 'orange' },
  { title: 'Wind down', time: '22:30 to 23:00', tone: 'blue' },
]

function AboutPanel() {
  return (
    <section className={styles.panel} aria-label="About Milos">
      <h2 className={styles.title}>Plan your day with a buddy</h2>
      <p className={styles.subtitle}>Your routine, your to-dos, and a friend who helps you keep up.</p>

      <div className={styles.sample} aria-hidden="true">
        <div className={styles.day}>
          <span className={styles.date}>Tuesday, 29 December</span>
          <div className={styles.usage}>
            {USAGE.map(({ kind, share }) => (
              <span key={kind} data-kind={kind} style={{ flexGrow: share }} />
            ))}
          </div>
          {TASKS.map(({ title, time, tone, isDone }) => (
            <div key={title} className={styles.task} data-tone={tone} data-done={isDone || undefined}>
              <span className={styles.taskTitle}>{title}</span>
              <span className={styles.time}>{time}</span>
              <span className={styles.tick}>{isDone && <CheckIcon size={13} strokeWidth={3.4} />}</span>
            </div>
          ))}
        </div>

        <div className={styles.buddy}>
          <div className={styles.buddyHeader}>
            <BuddyFace size={40} />
            <span className={styles.buddyName}>Buddy</span>
          </div>
          <span className={styles.bubble}>Deep work till 11:00, so I’ll stay quiet</span>
          <span className={styles.bubble}>Want the hour after it kept free?</span>
          <span className={styles.reply}>yes please</span>
        </div>
      </div>
    </section>
  )
}

export default AboutPanel
