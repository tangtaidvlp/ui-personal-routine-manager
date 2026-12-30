import { useState, useTransition, type CSSProperties } from 'react'
import { BuddyFace } from '../../../components/icons/index.ts'
import type { BuddyToneId } from '../../settings/types/settings.ts'
import { BUDDY_TONES, toneById } from '../utils/buddyTones.ts'
import styles from './BuddyTonePicker.module.css'

type BuddyTonePickerProps = {
  /** The saved tone. */
  value: BuddyToneId
  /** Saves the tone; rejects when it couldn't be saved. */
  onChange: (tone: BuddyToneId) => Promise<void>
}

type SaveState = 'idle' | 'saved' | 'error'

/**
 * Buddy's tone as six radio cards with a sample message in the picked tone (specs/F014 US1, contracts/ui.md).
 * Picking one saves it at once. A failed save puts the previous tone back: Buddy reads the tone from the
 * server, so an unsaved choice would have no effect (research R3).
 */
function BuddyTonePicker({ value, onChange }: BuddyTonePickerProps) {
  const [selected, setSelected] = useState<BuddyToneId>(value)
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [isSaving, startSaving] = useTransition()
  const picked = toneById(selected)

  const handleChange = (tone: BuddyToneId) => {
    if (tone === selected) return
    const previous = selected
    setSelected(tone)
    setSaveState('idle')
    startSaving(async () => {
      try {
        await onChange(tone)
        setSaveState('saved')
      } catch {
        setSelected(previous)
        setSaveState('error')
      }
    })
  }

  return (
    <div className={styles.picker}>
      <fieldset className={styles.group} disabled={isSaving}>
        <legend className="visually-hidden">Buddy tone</legend>
        <div className={styles.cards}>
          {BUDDY_TONES.map((tone, index) => (
            <label key={tone.id} className={styles.card} style={{ order: index * 2 }}>
              <input
                type="radio"
                name="buddy-tone"
                className={styles.input}
                value={tone.id}
                checked={selected === tone.id}
                onChange={() => handleChange(tone.id)}
                aria-labelledby={`tone-${tone.id}-name`}
                aria-describedby={`tone-${tone.id}-vibe`}
              />
              <span id={`tone-${tone.id}-name`} className={styles.name}>
                {tone.name}
              </span>
              <span id={`tone-${tone.id}-vibe`} className={styles.vibe}>
                {tone.vibe}
              </span>
            </label>
          ))}
          {/* On phones the sample sits under the picked card (CSS order), so the cards never move in the DOM. */}
          <div className={styles.sample} style={{ '--sample-order': BUDDY_TONES.indexOf(picked) * 2 + 1 } as CSSProperties}>
            <span className={styles.face}>
              <BuddyFace size={32} />
            </span>
            <div className={styles.said}>
              <p className={styles.bubble}>{picked.example}</p>
              <p className={styles.goodFor}>
                Good for {picked.bestFor} <span role="status">{saveState === 'saved' ? 'Saved.' : null}</span>
              </p>
            </div>
          </div>
        </div>
      </fieldset>
      {saveState === 'error' ? (
        <p className={styles.error} role="alert">
          Couldn&apos;t save your tone. Please try again.
        </p>
      ) : null}
    </div>
  )
}

export default BuddyTonePicker
