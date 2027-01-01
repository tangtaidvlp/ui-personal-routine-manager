import { autoUpdate, flip, offset, shift, useFloating } from '@floating-ui/react-dom'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import { formatClock, MINUTES_PER_DAY } from '../utils/clockText.ts'
import type { TimeFieldProps } from './TimeField.tsx'
import styles from './TimeField.module.css'

const MINUTES = Array.from({ length: 60 }, (_, minute) => minute)

type ClockColumnProps = {
  legend: string
  options: number[]
  value: number
  hasInitialFocus?: boolean
  isDisabled: (option: number) => boolean
  onPick: (option: number) => void
  onOptionClick?: (event: MouseEvent) => void
}

function ClockColumn({ legend, options, value, hasInitialFocus = false, isDisabled, onPick, onOptionClick }: ClockColumnProps) {
  const group = useId()
  const listRef = useRef<HTMLDivElement>(null)
  const isPlacedRef = useRef(false)

  // Scrolls only this list: scrollIntoView would move the dialog too.
  useEffect(() => {
    const list = listRef.current
    const input = list?.querySelector<HTMLInputElement>('input:checked')
    const row = input?.parentElement
    if (!list || !row) return
    const isVisible = row.offsetTop >= list.scrollTop && row.offsetTop + row.offsetHeight <= list.scrollTop + list.clientHeight
    if (!isPlacedRef.current || !isVisible) list.scrollTop = row.offsetTop - (list.clientHeight - row.offsetHeight) / 2
    if (!isPlacedRef.current && hasInitialFocus) input.focus({ preventScroll: true })
    isPlacedRef.current = true
  }, [value, hasInitialFocus])

  return (
    <fieldset className={styles.column}>
      <legend className={styles.legend}>{legend}</legend>
      <div ref={listRef} className={styles.options}>
        {options.map((option) => (
          <label key={option} className={styles.option}>
            <input type="radio" name={group} className={styles.optionInput} checked={option === value} disabled={isDisabled(option)} onChange={() => onPick(option)} onClick={onOptionClick} />
            <span>{String(option).padStart(2, '0')}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** The field opens an hour and a minute column that float over the form. Picking a minute, Enter, Escape or a click outside closes them. */
function TimePopupField({ label, value, min = 0, allowsMidnightEnd = false, onChange }: TimeFieldProps) {
  const [isOpen, setIsOpen] = useState(false)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const { refs, floatingStyles } = useFloating({
    strategy: 'fixed',
    placement: 'bottom-end',
    middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
    whileElementsMounted: autoUpdate,
  })

  const time = formatClock(value)
  const [hour, minute] = time.split(':').map(Number)
  const last = allowsMidnightEnd ? MINUTES_PER_DAY : MINUTES_PER_DAY - 1
  const hours = Array.from({ length: allowsMidnightEnd ? 25 : 24 }, (_, option) => option)
  const pick = (minutes: number) => onChange(Math.min(Math.max(minutes, min), last))

  useEffect(() => {
    if (!isOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setIsOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [isOpen])

  const close = () => {
    setIsOpen(false)
    buttonRef.current?.focus()
  }

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' && event.key !== 'Enter') return
    // Otherwise Escape closes the whole dialog and Enter saves it.
    event.preventDefault()
    event.stopPropagation()
    close()
  }

  return (
    <div
      ref={(element) => {
        wrapperRef.current = element
        refs.setReference(element)
      }}
      className={styles.wrapper}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false)
      }}
    >
      <button ref={buttonRef} type="button" className={styles.field} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span className={styles.label}>{label}</span> <span className={styles.time}>{time}</span>
      </button>
      {isOpen ? (
        <div ref={refs.setFloating} role="group" aria-label={label} data-dialog-popup className={styles.popup} style={floatingStyles} onKeyDown={handleKeyDown}>
          <ClockColumn legend="Hour" options={hours} value={hour} hasInitialFocus isDisabled={(option) => option * 60 + 59 < min} onPick={(option) => pick(option * 60 + minute)} />
          <ClockColumn
            legend="Minute"
            options={MINUTES}
            value={minute}
            isDisabled={(option) => hour * 60 + option < min || hour * 60 + option > last}
            onPick={(option) => pick(hour * 60 + option)}
            onOptionClick={(event) => {
              // Arrow keys also click a radio, with no click count: they keep the popup open.
              if (event.detail > 0) close()
            }}
          />
        </div>
      ) : null}
    </div>
  )
}

export default TimePopupField
