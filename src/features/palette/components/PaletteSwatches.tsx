import type { CSSProperties, KeyboardEvent } from 'react'
import { CheckIcon, PlusIcon } from '../../../components/icons/index.ts'
import type { PaletteEntry } from '../types/palette.ts'
import { isCustomColor, needsInkTick, resolveTaskColor } from '../utils/taskColor.ts'
import styles from './PaletteSwatches.module.css'

export type PaletteSwatchesProps = {
  /** Palette id, `#RRGGBB`, or null for "let the server choose". */
  value: string | null
  onChange: (value: string) => void
  palette: PaletteEntry[] | null
  /** Show the Custom swatch (default true). */
  allowCustom?: boolean
}

// <input type="color"> needs a literal #rrggbb starting value; this is task data, not styling.
const CUSTOM_DEFAULT = '#2563EB'

/**
 * Task colour picker (specs/F005): one row of dots, one per backend palette entry, plus "+"
 * for an exact colour. Dots use the same light/dark CSS variables as task cards.
 */
function PaletteSwatches({ value, onChange, palette, allowCustom = true }: PaletteSwatchesProps) {
  const customValue = isCustomColor(value) ? value : null
  const entries = palette ?? []
  const hasTabStop = entries.some((entry) => entry.id === value)

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + entries.length) % entries.length
    onChange(entries[next].id)
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus()
  }

  return (
    <div className={styles.row} role="radiogroup" aria-label="Colour">
      {entries.map((entry, index) => (
        <button
          key={entry.id}
          type="button"
          role="radio"
          aria-checked={value === entry.id}
          aria-label={entry.label}
          title={entry.label}
          tabIndex={value === entry.id || (!hasTabStop && index === 0) ? 0 : -1}
          className={styles.swatch}
          style={resolveTaskColor(entry.id, palette) as CSSProperties}
          data-tick-light={needsInkTick(entry.light.accent) ? 'ink' : undefined}
          data-tick-dark={needsInkTick(entry.dark.accent) ? 'ink' : undefined}
          onClick={() => onChange(entry.id)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          <span className={styles.dot}>{value === entry.id ? <CheckIcon size={16} strokeWidth={3} /> : null}</span>
        </button>
      ))}
      {allowCustom && (
        <label
          className={styles.swatch}
          title="Your own colour"
          style={resolveTaskColor(customValue, palette) as CSSProperties}
          data-custom={customValue ? 'picked' : 'empty'}
        >
          <input
            type="color"
            className={styles.colorInput}
            aria-label="Your own colour"
            value={customValue ?? CUSTOM_DEFAULT}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
          />
          <span className={styles.dot} aria-hidden="true">
            <PlusIcon size={16} />
          </span>
        </label>
      )}
    </div>
  )
}

export default PaletteSwatches
