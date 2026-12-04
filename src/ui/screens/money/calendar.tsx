// src/ui/screens/money/calendar.tsx
// The month calendar of the money picture: a real table, one button a day, one Tab stop and the arrow keys. When its
// cells cannot hold their figures at the width or text size in use, the screen shows the list instead.
import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react'
import type { GridCell } from '../../../packages/domain'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import styles from './calendar.module.css'
import type { MoneyPicture } from './money-picture'

const LARGE_TEXT_PX = 24
export const LEGEND_ID = 'money-calendar-legend'
const WEEKDAYS = [
  ['Sun', 'Sunday'],
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday'],
] as const

const KEY: string[] = ['First short day', 'Short', 'Pay expected, not counted', 'After the plan ends', 'One-off cost']
const KEY_MARKS = ['firstShort', 'short', 'pay', 'after', 'oneOff'] as const

export function CalendarKey(): ReactElement {
  return (
    <ul className={styles.key} aria-label="Key to the calendar">
      {KEY.map((word, index) => (
        <li key={word}>
          <span className={`${styles.swatch} ${styles[KEY_MARKS[index] ?? 'short']}`} aria-hidden="true" />
          {word}
        </li>
      ))}
    </ul>
  )
}

function cellClass(cell: GridCell, selected: boolean): string {
  const parts = [styles.cell]
  if (cell.kind !== 'day') parts.push(styles.muted)
  if (cell.short) parts.push(styles.short)
  if (cell.firstShort) parts.push(styles.firstShort)
  if (cell.afterPlan) parts.push(styles.after)
  if (selected) parts.push(styles.selected)
  return parts.join(' ')
}

function CellBody(props: { cell: GridCell }): ReactElement {
  const { cell } = props
  return (
    <span className={styles.inner} data-cell-inner="" aria-hidden={cell.kind === 'day' ? true : undefined}>
      <span className={styles.date}>{cell.dateText}</span>
      {cell.figure === null ? null : (
        <span className={styles.figure}>
          <DaggerFigure money={cell.figure} className={styles.figureText} />
        </span>
      )}
      {cell.payExpected ? (
        <span className={styles.tag}>
          Pay<span className={styles.sr}> expected, not counted</span>
        </span>
      ) : null}
      {cell.oneOff.length > 0 ? <span className={styles.bar} aria-hidden="true" /> : null}
    </span>
  )
}

/** Moves among the day buttons by day, week and row ends. Returns the date to move to, or null. */
export function moveTo(weeks: GridCell[][], from: string, key: string): string | null {
  const flat = weeks.flat().filter((cell) => cell.kind === 'day')
  const at = flat.findIndex((cell) => cell.date === from)
  if (at < 0) return null
  const step = (days: number): string => {
    const wanted = new Date(`${from}T00:00:00Z`)
    wanted.setUTCDate(wanted.getUTCDate() + days)
    const date = wanted.toISOString().slice(0, 10)
    const found = flat.find((cell) => cell.date === date)
    if (found !== undefined) return found.date
    // Past either end of the days that have figures, stop on the last or first of them.
    return (days > 0 ? flat[flat.length - 1] : flat[0])?.date ?? from
  }
  const row = weeks.find((week) => week.some((cell) => cell.date === from))?.filter((cell) => cell.kind === 'day') ?? []
  switch (key) {
    case 'ArrowRight':
      return flat[Math.min(at + 1, flat.length - 1)]?.date ?? null
    case 'ArrowLeft':
      return flat[Math.max(at - 1, 0)]?.date ?? null
    case 'ArrowDown':
      return step(7)
    case 'ArrowUp':
      return step(-7)
    case 'Home':
      return row[0]?.date ?? null
    case 'End':
      return row[row.length - 1]?.date ?? null
    default:
      return null
  }
}

export function Calendar(props: {
  picture: MoneyPicture
  selected: string
  onSelect: (date: string) => void
  /** Called with true when a cell cannot hold its figure, and false when all of them can. */
  onFit: (fits: boolean) => void
  hidden: boolean
}): ReactElement | null {
  const { picture, selected, onSelect, onFit, hidden } = props
  const grid = picture.calendar
  const wrapper = useRef<HTMLDivElement>(null)
  const table = useRef<HTMLTableElement>(null)
  // The tab stop is the selected day. It follows the arrow keys while focus is inside the calendar.
  const [moved, setMoved] = useState<string | null>(null)
  const active = moved ?? selected
  const refs = useRef(new Map<string, HTMLButtonElement>())

  const measure = useCallback(() => {
    const root = wrapper.current
    if (root === null) return
    // A cell that needs more room than it has: its content is wider than the cell.
    const crowded = [...root.querySelectorAll<HTMLElement>('[data-cell-inner]')].some(
      (element) => element.scrollWidth > element.clientWidth + 1,
    )
    // At 150 percent text or more a cell would hold a figure only in a few lines of very large type: the list reads better.
    const large = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) >= LARGE_TEXT_PX
    onFit(!crowded && !large)
  }, [onFit])

  // Every render can change a cell's content, so the fit is read after each one.
  useLayoutEffect(() => {
    measure()
  })

  useLayoutEffect(() => {
    const root = wrapper.current
    if (root === null || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [measure])

  if (grid === null) return null

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, date: string): void => {
    const target = moveTo(grid.weeks, date, event.key)
    if (target === null) return
    event.preventDefault()
    setMoved(target)
    refs.current.get(target)?.focus()
  }

  return (
    <div
      ref={wrapper}
      className={`${styles.wrapper} ${hidden ? styles.measuring : ''}`}
      aria-hidden={hidden || undefined}
    >
      <table ref={table} className={styles.table} aria-describedby={picture.legend.length > 0 ? LEGEND_ID : undefined}>
        <caption className={styles.caption}>{`${picture.calendarHeading}, ${grid.caption}`}</caption>
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long]) => (
              <th key={short} scope="col" className={styles.weekday}>
                <abbr title={long}>{short}</abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.weeks.map((week) => (
            <tr key={week[0]?.date}>
              {week.map((cell) => (
                <td key={cell.date} className={cellClass(cell, cell.date === selected)}>
                  {cell.kind === 'day' ? (
                    <button
                      type="button"
                      className={styles.button}
                      ref={(element) => {
                        if (element === null) refs.current.delete(cell.date)
                        else refs.current.set(cell.date, element)
                      }}
                      tabIndex={hidden ? -1 : cell.date === active ? 0 : -1}
                      onClick={() => {
                        setMoved(null)
                        onSelect(cell.date)
                      }}
                      onBlur={(event) => {
                        if (!table.current?.contains(event.relatedTarget)) setMoved(null)
                      }}
                      onKeyDown={(event) => onKeyDown(event, cell.date)}
                    >
                      <span className={styles.sr}>{cell.name}</span>
                      <CellBody cell={cell} />
                    </button>
                  ) : (
                    <div className={styles.plainCell}>
                      <CellBody cell={cell} />
                    </div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The calendar as one row a day: the list a screen reader can read in order, and what the person can ask for. */
export function DayList(props: { picture: MoneyPicture }): ReactElement {
  const { picture } = props
  return (
    <table className={styles.list}>
      <caption className={styles.caption}>{picture.calendarHeading}</caption>
      <thead>
        <tr>
          <th scope="col">Day</th>
          <th scope="col" className={styles.amountColumn}>
            Money left
          </th>
        </tr>
      </thead>
      <tbody>
        {picture.listDays.map((day) => (
          <tr key={day.label}>
            <th scope="row" className={styles.dayCell}>
              {day.label}
            </th>
            <td>
              <ProjectedAmount money={day.money} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export { Legend }
