// src/ui/parts/custom-calendar-picker.tsx
// Reusable modal date picker matching docs/third-build/controls/: readable trigger button with calendar glyph,
// 44x44 day grid even at 320px, single-tab-stop arrow/Home/End/PageUp/PageDown navigation, bounded touch/pen month swipe,
// optional "I'm not sure yet" choice, and plain typed ISO fallback. Dates stay pure LocalDate (YYYY-MM-DD).
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react'
import { addDays, daysBetween, isLocalDate, type LocalDate } from '../../packages/domain'
import { GuideIcon } from '../guide/guide-icons'
import { MaterialBackdrop } from '../guide/lightroom'
import { isFullMotion } from '../guide/scene-transition'
import { swipeDirection, useSwipe } from '../guide/use-swipe'
import { play } from '../motion/play'
import styles from './custom-calendar-picker.module.css'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const
const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
const WEEKDAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const

function partsOf(iso: LocalDate): { year: number; month: number; day: number } {
  return {
    year: Number(iso.slice(0, 4)),
    month: Number(iso.slice(5, 7)),
    day: Number(iso.slice(8, 10)),
  }
}

function makeIso(year: number, month: number, day: number): LocalDate {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function weekdayOf(iso: LocalDate): number {
  const { year, month, day } = partsOf(iso)
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

export function clampLocalDate(date: LocalDate, min?: LocalDate, max?: LocalDate): LocalDate {
  if (min !== undefined && daysBetween(min, date) < 0) return min
  if (max !== undefined && daysBetween(date, max) < 0) return max
  return date
}

export function shiftMonth(iso: LocalDate, delta: number, min?: LocalDate, max?: LocalDate): LocalDate {
  const { year, month, day } = partsOf(iso)
  const total = year * 12 + (month - 1) + delta
  const nextYear = Math.floor(total / 12)
  const nextMonth = (total % 12) + 1
  const clampedDay = Math.min(day, daysInMonth(nextYear, nextMonth))
  return clampLocalDate(makeIso(nextYear, nextMonth, clampedDay), min, max)
}

export function formatReadableDate(iso: LocalDate): string {
  const { year, month, day } = partsOf(iso)
  return `${SHORT_MONTHS[month - 1] ?? ''} ${day}, ${year}`
}

export function formatFullDateLabel(iso: LocalDate): string {
  const { year, month, day } = partsOf(iso)
  const weekday = WEEKDAYS_FULL[weekdayOf(iso)] ?? ''
  return `${weekday}, ${MONTHS[month - 1] ?? ''} ${day}, ${year}`
}

export function formatMonthHeading(iso: LocalDate): string {
  const { year, month } = partsOf(iso)
  return `${MONTHS[month - 1] ?? ''} ${year}`
}

/** Interprets a horizontal touch/pen swipe across the calendar grid: >= 48px horizontal, > 1.5x vertical. */
export const swipeMonthDirection = swipeDirection

export function CustomCalendarPicker(props: {
  id: string
  label: string
  labelledBy?: string
  hideLabel?: boolean
  value: LocalDate | null
  min?: LocalDate
  max?: LocalDate
  initialFocus?: LocalDate
  allowUnsure?: boolean
  unsureLabel?: string
  placeholderLabel?: string
  describedBy?: string
  invalid?: boolean
  errorNode?: ReactNode
  onChange: (value: LocalDate | null) => void
  className?: string
  disabled?: boolean
}): ReactElement {
  const {
    id,
    label,
    labelledBy,
    hideLabel = false,
    value,
    min,
    max,
    initialFocus,
    allowUnsure = false,
    unsureLabel = 'I’m not sure yet',
    placeholderLabel,
    describedBy,
    invalid,
    errorNode,
    onChange,
    className,
    disabled = false,
  } = props

  const titleId = useId()
  const autoLabelId = useId()
  const labelId = labelledBy ?? autoLabelId
  const valueId = `${id}-value`
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const weekGridRef = useRef<HTMLDivElement>(null)
  const [daysNode, setDaysNode] = useState<HTMLDivElement | null>(null)

  const fallbackDate: LocalDate = clampLocalDate(value ?? initialFocus ?? min ?? '2026-12-13', min, max)
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState<LocalDate>(fallbackDate)
  const [typedOpen, setTypedOpen] = useState(false)
  const [typedText, setTypedText] = useState(value ?? '')
  const [typedError, setTypedError] = useState('')
  const [liveMonth, setLiveMonth] = useState('')
  const monthDirRef = useRef<-1 | 0 | 1>(0)
  const prevMonthKeyRef = useRef<string>(fallbackDate.slice(0, 7))

  const closeAndReturn = useCallback((): void => {
    setOpen(false)
    setTypedOpen(false)
    setTypedError('')
    setLiveMonth('')
    queueMicrotask(() => triggerRef.current?.focus())
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return undefined
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) closeAndReturn()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => {
      dialog.removeEventListener('click', onBackdrop)
    }
  }, [open, closeAndReturn])

  useEffect(() => {
    if (!open || typedOpen) return
    const activeButton = daysNode?.querySelector<HTMLButtonElement>(`button[data-date="${cursor}"]`)
    activeButton?.focus()
  }, [open, cursor, typedOpen, daysNode])

  const { year, month } = partsOf(cursor)
  const monthKey = cursor.slice(0, 7)

  useLayoutEffect(() => {
    if (!open) {
      prevMonthKeyRef.current = monthKey
      monthDirRef.current = 0
      return
    }
    if (prevMonthKeyRef.current === monthKey) return
    prevMonthKeyRef.current = monthKey
    const dir = monthDirRef.current
    monthDirRef.current = 0
    if (dir !== 0 && isFullMotion() && weekGridRef.current !== null) {
      void play(
        weekGridRef.current,
        [
          { opacity: 0.55, transform: `translateX(${dir * 16}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { id: 'picker-month-shift', duration: 210, easing: 'ease-out' },
        'full',
      )
    }
  }, [open, monthKey])

  const firstWeekday = weekdayOf(makeIso(year, month, 1))
  const totalDays = daysInMonth(year, month)
  const prevLastDay = makeIso(
    month === 1 ? year - 1 : year,
    month === 1 ? 12 : month - 1,
    daysInMonth(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1),
  )
  const nextFirstDay = makeIso(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1)
  const canGoEarlier = min === undefined || daysBetween(min, prevLastDay) >= 0
  const canGoLater = max === undefined || daysBetween(nextFirstDay, max) >= 0

  const stepMonth = useCallback(
    (delta: -1 | 1): void => {
      if (delta === -1 && !canGoEarlier) return
      if (delta === 1 && !canGoLater) return
      monthDirRef.current = delta
      const next = shiftMonth(cursor, delta, min, max)
      setCursor(next)
      if (next.slice(0, 7) !== cursor.slice(0, 7)) setLiveMonth(formatMonthHeading(next))
    },
    [canGoEarlier, canGoLater, cursor, max, min],
  )

  useSwipe(daysNode, open, stepMonth)

  const onGridKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const { key } = event
    if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault()
      stepMonth(key === 'PageUp' ? -1 : 1)
      return
    }
    const dayOfWeek = weekdayOf(cursor)
    const offset =
      key === 'ArrowLeft'
        ? -1
        : key === 'ArrowRight'
          ? 1
          : key === 'ArrowUp'
            ? -7
            : key === 'ArrowDown'
              ? 7
              : key === 'Home'
                ? -dayOfWeek
                : key === 'End'
                  ? 6 - dayOfWeek
                  : null
    if (offset === null) return
    event.preventDefault()
    const next = clampLocalDate(addDays(cursor, offset), min, max)
    if (next.slice(0, 7) !== cursor.slice(0, 7)) {
      monthDirRef.current = next > cursor ? 1 : -1
      setLiveMonth(formatMonthHeading(next))
    }
    setCursor(next)
  }

  const applyTyped = (): void => {
    const trimmed = typedText.trim()
    if (trimmed === '' && allowUnsure) {
      onChange(null)
      closeAndReturn()
      return
    }
    if (!isLocalDate(trimmed)) {
      setTypedError('Enter a date as YYYY-MM-DD, like 2026-12-18.')
      return
    }
    const parsed: LocalDate = trimmed
    if (min !== undefined && daysBetween(min, parsed) < 0) {
      setTypedError(`Choose ${formatReadableDate(min)} or later.`)
      return
    }
    if (max !== undefined && daysBetween(parsed, max) < 0) {
      setTypedError(`Choose ${formatReadableDate(max)} or earlier.`)
      return
    }
    onChange(parsed)
    closeAndReturn()
  }

  const cells: (LocalDate | null)[] = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let d = 1; d <= totalDays; d += 1) cells.push(makeIso(year, month, d))

  return (
    <div className={className === undefined ? styles.field : `${styles.field} ${className}`}>
      {hideLabel ? null : (
        <span id={labelId} className={styles.label}>
          {label}
        </span>
      )}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        className={styles.box}
        aria-haspopup="dialog"
        aria-labelledby={`${labelId} ${valueId}`}
        aria-describedby={describedBy}
        data-invalid={invalid === true ? 'true' : undefined}
        onClick={() => {
          setCursor(clampLocalDate(value ?? initialFocus ?? min ?? '2026-12-13', min, max))
          setTypedText(value ?? '')
          setTypedError('')
          setTypedOpen(false)
          setLiveMonth('')
          setOpen(true)
        }}
      >
        <span id={valueId} className={styles.valueText}>
          {value === null ? (placeholderLabel ?? unsureLabel) : formatReadableDate(value)}
        </span>
        <GuideIcon name="calendar" size={20} className={styles.glyph} />
      </button>
      {errorNode}

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        data-study-dialog=""
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault()
          closeAndReturn()
        }}
      >
        {open ? (
          <>
            <MaterialBackdrop tone="paper" />
            <div className={styles.inner}>
              <div className={styles.top}>
                <h2 id={titleId} className={styles.title}>
                  {label}
                </h2>
                <button type="button" className={styles.iconBtn} aria-label="Close calendar" onClick={closeAndReturn}>
                  <GuideIcon name="close" size={20} />
                </button>
              </div>

              <div className={styles.monthBar}>
                <button
                  type="button"
                  className={styles.iconBtn}
                  disabled={!canGoEarlier}
                  aria-label="Previous month"
                  onClick={() => stepMonth(-1)}
                >
                  <GuideIcon name="prev" size={20} />
                </button>
                <strong className={styles.monthLabel}>{formatMonthHeading(cursor)}</strong>
                <button
                  type="button"
                  className={styles.iconBtn}
                  disabled={!canGoLater}
                  aria-label="Next month"
                  onClick={() => stepMonth(1)}
                >
                  <GuideIcon name="next" size={20} />
                </button>
              </div>

              <div ref={setDaysNode} className={styles.days}>
                <div className={styles.week} aria-hidden="true">
                  {WEEKDAYS_SHORT.map((dayName) => (
                    <span key={dayName} className={styles.weekday}>
                      {dayName}
                    </span>
                  ))}
                </div>
                <div ref={weekGridRef} className={styles.week}>
                  {cells.map((cellDate, index) => {
                    if (cellDate === null) return <span key={`pad-${index}`} className={styles.pad} />
                    const outOfRange =
                      (min !== undefined && daysBetween(min, cellDate) < 0) ||
                      (max !== undefined && daysBetween(cellDate, max) < 0)
                    const isSelected = value === cellDate
                    const isFocused = cursor === cellDate
                    return (
                      <button
                        key={cellDate}
                        type="button"
                        data-date={cellDate}
                        disabled={outOfRange}
                        tabIndex={isFocused ? 0 : -1}
                        aria-label={formatFullDateLabel(cellDate)}
                        aria-pressed={isSelected}
                        className={isSelected ? `${styles.dayBtn} ${styles.daySelected}` : styles.dayBtn}
                        onKeyDown={onGridKeyDown}
                        onClick={() => {
                          onChange(cellDate)
                          closeAndReturn()
                        }}
                      >
                        {Number(cellDate.slice(8, 10))}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className={styles.footActions}>
                {allowUnsure ? (
                  <button
                    type="button"
                    className={styles.linkBtn}
                    onClick={() => {
                      onChange(null)
                      closeAndReturn()
                    }}
                  >
                    {unsureLabel}
                  </button>
                ) : null}
                <button
                  type="button"
                  className={styles.linkBtn}
                  aria-expanded={typedOpen}
                  onClick={() => setTypedOpen((now) => !now)}
                >
                  {typedOpen ? 'Hide typed date' : 'Type a date instead'}
                </button>
                <button type="button" className={styles.linkBtn} onClick={closeAndReturn}>
                  Cancel
                </button>
              </div>

              {typedOpen ? (
                <div className={styles.typedBox}>
                  <label htmlFor={`${id}-typed`} className={styles.typedLabel}>
                    Date (YYYY-MM-DD)
                  </label>
                  <div className={styles.typedRow}>
                    <input
                      id={`${id}-typed`}
                      type="text"
                      inputMode="numeric"
                      className={styles.typedInput}
                      value={typedText}
                      placeholder="2026-12-18"
                      aria-describedby={typedError === '' ? undefined : `${id}-typed-error`}
                      onChange={(event) => {
                        setTypedText(event.target.value)
                        setTypedError('')
                      }}
                    />
                    <button type="button" className={styles.applyBtn} onClick={applyTyped}>
                      Use date
                    </button>
                  </div>
                  {typedError === '' ? null : (
                    <output id={`${id}-typed-error`} className={styles.typedError}>
                      {typedError}
                    </output>
                  )}
                </div>
              ) : null}
              <output className={styles.srOnly} aria-live="polite">
                {liveMonth}
              </output>
            </div>
          </>
        ) : null}
      </dialog>
    </div>
  )
}
