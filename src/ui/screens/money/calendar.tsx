// src/ui/screens/money/calendar.tsx
// The month calendar of the money picture: a real table, one button a day, one Tab stop and the arrow keys. When its
// cells cannot hold their figures at the width or text size in use, the screen shows the list instead.
import { useCallback, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { addDays, type GridCell } from '../../../packages/domain'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import controls from '../../parts/controls.module.css'
import styles from './calendar.module.css'
import { keyEntries } from './calendar-key'
import { DEBITS, MONEY_AVAILABLE, MONEY_LEFTOVER } from './day-panel'
import type { MoneyPicture, MonthSummary, PictureMonth } from './money-picture'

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

/** `pay` is true when a day the calendar draws has expected pay, and `backOnTrack` when one carries the what-if ring:
 *  the only times the key has a line about them. */
export function CalendarKey(props: { pay: boolean; backOnTrack: boolean; monthly: boolean }): ReactElement {
  return (
    <ul className={styles.key} aria-label="Key to the calendar">
      {keyEntries(props).map(({ word, mark }) => (
        <li key={word}>
          <span className={`${styles.swatch} ${styles[mark]}`} aria-hidden="true" />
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
  if (cell.payExpected) parts.push(styles.pay)
  if (cell.backOnTrack) parts.push(styles.hasRing)
  if (selected) parts.push(styles.selected)
  return parts.join(' ')
}

function CellBody(props: { cell: GridCell }): ReactElement {
  const { cell } = props
  // A plain day, with no one-off cost and not short, centers its figure in the space under the date.
  const listed = [...cell.oneOff, ...cell.monthly]
  const plain = cell.kind === 'day' && listed.length === 0 && !cell.short
  return (
    <span className={styles.inner} data-cell-inner="" aria-hidden={cell.kind === 'day' ? true : undefined}>
      {cell.firstShort && !cell.backOnTrack ? <Ring className={styles.ringDate} /> : null}
      <span className={styles.date} data-cell-date="">
        {/* On the back-on-track day the date is the green ring's pill, so the pencil goes round the pill, from its box. */}
        {cell.firstShort && cell.backOnTrack ? <Ring className={styles.ringPill} /> : null}
        {cell.dateText}
      </span>
      {listed.length > 0 ? (
        // Under the date, with a line between the label and the figure. The button's name already says the same words.
        <>
          <span className={styles.oneOff}>
            {listed.map((text) => (
              <span key={text} className={styles.oneOffText}>
                {text}
              </span>
            ))}
          </span>
          <span className={styles.rule} data-one-off-rule="" />
        </>
      ) : null}
      <span className={plain ? `${styles.middle} ${styles.centered}` : styles.middle} data-cell-middle="">
        {cell.figure === null ? null : (
          <span className={styles.figure}>
            {cell.firstShort ? <Ring className={styles.ringFigure} /> : null}
            <DaggerFigure money={cell.figure} className={styles.figureText} />
          </span>
        )}
        {cell.payExpected ? (
          <span className={styles.tag}>
            Pay<span className={styles.sr}> expected, not counted</span>
          </span>
        ) : null}
      </span>
    </span>
  )
}

/** The pencil ring of the first short day, as in the redesign mockup (ticket 55). It is drawn on top of the hatch, the
 *  double border and the word short, which say the same without colour, and it is hidden from assistive technology: the
 *  day's name already says first short day. From 64em it goes round the figure, as the mockup draws it. Below 64em the
 *  word short fills a day 44 pixels wide, so the ring goes round the date instead, and round the green ring when the
 *  day is also the back-on-track day. The cell draws both and its style shows one. Each loop runs along the edges of its box and is a rounded oblong, not an oval, so its corners stay clear
 *  of the letters inside it. */
function Ring(props: { className: string | undefined }): ReactElement {
  return (
    <svg
      className={props.className}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={styles.ringPath}
        pathLength={1}
        d="M30 2 C 52 0.5, 72 1, 80 1.5 C 92 2.5, 99 10, 99 24 C 99.5 45, 99.5 60, 98.5 76 C 97.5 91, 90 98.5, 76 98.5 C 56 99.5, 42 99.5, 24 98.5 C 10 97.5, 1 90, 1 75 C 0.5 56, 0.5 42, 1.5 24 C 2.5 10, 11 2.5, 26 2 C 36 1.5, 44 0.5, 52 0.5"
      />
    </svg>
  )
}

/** Moves among the day buttons by day, week and row ends. Returns the date to move to, or null. */
export function moveTo(weeks: GridCell[][], from: string, key: string): string | null {
  const flat = weeks.flat().filter((cell) => cell.kind === 'day')
  const at = flat.findIndex((cell) => cell.date === from)
  if (at < 0) return null
  const step = (days: number): string => {
    const date = addDays(from, days)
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

export const MORE_INFO = 'More info'
export const LESS_INFO = 'Less info'
export const RANGE_WORDS = 'Assets can cover'
export const MONTH_BAR = 'Months the calendar covers'

/** The month a date is in, as 'YYYY-MM'. */
const monthOfDate = (date: string | null): string | null => (date === null ? null : date.slice(0, 7))

/** The three figures of a month shown as a summary, in the day panel's labels. */
function MonthFigures(props: { summary: MonthSummary; laterPays: string | null }): ReactElement {
  const { summary, laterPays } = props
  return (
    <>
      <dl className={styles.summary}>
        <div className={styles.summaryRow}>
          <dt>{MONEY_AVAILABLE}</dt>
          <dd>
            <DaggerFigure money={summary.available} className={styles.summaryFigure} />
          </dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>{DEBITS}</dt>
          <dd>
            <DaggerFigure money={summary.debits} className={styles.summaryFigure} />
          </dd>
        </div>
        <div className={styles.summaryRow}>
          <dt>{MONEY_LEFTOVER}</dt>
          <dd>
            <DaggerFigure money={summary.leftover} className={styles.summaryTotal} />
          </dd>
        </div>
      </dl>
      {laterPays === null ? null : <p className={styles.summaryPays}>{laterPays}</p>}
    </>
  )
}

export function Calendar(props: {
  picture: MoneyPicture
  /** The chosen day, or null while none is chosen. */
  selected: string | null
  onSelect: (date: string) => void
  /** Called when a month closes over the chosen day: the choice is no more. */
  onClear: () => void
  /** Called with true when a cell cannot hold its figure, and false when all of them can. `hadFocus` is true when focus
   *  was inside the calendar when it was measured, so that a change to the list can put focus somewhere that stays. */
  onFit: (fits: boolean, hadFocus: boolean) => void
  hidden: boolean
}): ReactElement | null {
  const { picture, selected, onSelect, onClear, onFit, hidden } = props
  const months = picture.months
  const wrapper = useRef<HTMLDivElement>(null)
  // Each visible grid has one Tab stop: the chosen day when it is in the grid, else the picture's first stop when it is
  // there, else the grid's first day. The stop follows the arrow keys while focus is inside the grid.
  const [moved, setMoved] = useState<string | null>(null)
  // The months the person opened into the grid. A chosen day's month is opened with the choice, as when a day held for
  // one trip comes back, and closing that month clears the choice, so a chosen day is never hidden in a summary.
  const selectedMonth = monthOfDate(selected)
  const [opened, setOpened] = useState<ReadonlySet<string>>(
    () => new Set(selectedMonth === null ? [] : [selectedMonth]),
  )
  // The month shown below the month bar: the month of a chosen day when there is one, else the first.
  const [chosen, setChosen] = useState(() => selectedMonth ?? months[0]?.key ?? '')
  const [seen, setSeen] = useState(selected)
  if (seen !== selected) {
    setSeen(selected)
    // A day chosen or restored in another month brings that month up, opened into its grid.
    if (selectedMonth !== null && selectedMonth !== chosen) setChosen(selectedMonth)
    if (selectedMonth !== null && !opened.has(selectedMonth)) setOpened(new Set([...opened, selectedMonth]))
  }
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const moreRefs = useRef(new Map<string, HTMLButtonElement>())

  const measure = useCallback(() => {
    const root = wrapper.current
    if (root === null) return
    const rootPx = Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
    // A cell that needs more room than it has: its content is wider than the cell. A one-off label is one line cut short
    // with an ellipsis, so it counts here but never widens the cell. Every month counts, the months shown as a summary
    // too (each is laid out off screen), so opening a month never changes the answer.
    const crowded = [...root.querySelectorAll<HTMLElement>('[data-cell-inner]')].some(
      (element) => element.scrollWidth > element.clientWidth + 1,
    )
    // At 150 percent text or more a cell would hold a figure only in a few lines of very large type: the list reads better.
    const large = rootPx >= LARGE_TEXT_PX
    onFit(!crowded && !large, root.contains(document.activeElement))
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

  const first = months[0]
  if (picture.calendar === null || first === undefined) return null
  const ends = picture.calendar.captionEnds

  const toggle = (key: string): void => {
    const next = new Set(opened)
    if (next.has(key)) {
      next.delete(key)
      // The chosen day was in this month: with its cell gone the panel returns to How long it lasts.
      if (selectedMonth === key) {
        setMoved(null)
        onClear()
      }
    } else next.add(key)
    setOpened(next)
    // The button stays where it is and keeps focus, as a click does not focus a button on every browser.
    moreRefs.current.get(key)?.focus()
  }

  const stopOf = (month: PictureMonth): string | undefined => {
    if (moved !== null && month.dates.includes(moved)) return moved
    if (selected !== null && month.dates.includes(selected)) return selected
    if (picture.tabStop !== null && month.dates.includes(picture.tabStop)) return picture.tabStop
    return month.dates[0]
  }

  const grid = (month: PictureMonth, caption: ReactNode): ReactElement => {
    const active = stopOf(month)
    return (
      <table
        className={styles.table}
        aria-describedby={picture.legend.length > 0 ? LEGEND_ID : undefined}
        data-month-grid={month.key}
      >
        {caption}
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
          {month.weeks.map((week) => (
            <tr key={week[0]?.date}>
              {week.map((cell) => (
                <td key={cell.date} className={cellClass(cell, cell.kind === 'day' && cell.date === selected)}>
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
                        if (!event.currentTarget.closest('table')?.contains(event.relatedTarget)) setMoved(null)
                      }}
                      onKeyDown={(event) => {
                        const target = moveTo(month.weeks, cell.date, event.key)
                        if (target === null) return
                        event.preventDefault()
                        setMoved(target)
                        refs.current.get(target)?.focus()
                      }}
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
    )
  }

  // The month bar and the month blocks follow the months drawn, not the heading, which can end sooner.
  const multi = months.length > 1
  const shown = months.find((month) => month.key === chosen) ?? first

  // A different month: a chosen day in the month left behind is no longer in view, so the choice is cleared and the panel
  // area returns to How long it lasts.
  const choose = (key: string): void => {
    setChosen(key)
    if (selectedMonth !== null && selectedMonth !== key) {
      setMoved(null)
      onClear()
    }
  }

  const monthBlock = (month: PictureMonth): ReactElement => {
    const open = month.summary === null || opened.has(month.key)
    const headingId = `money-month-${month.key}`
    const bodyId = `money-month-body-${month.key}`
    return (
      <div key={month.key} className={styles.month} data-month={month.key}>
        <div className={styles.monthHead}>
          <h3 id={headingId} className={styles.monthHeading}>
            {month.heading}
          </h3>
          {month.summary === null ? null : (
            <button
              type="button"
              className={`${controls.plain} ${styles.more}`}
              aria-controls={bodyId}
              aria-expanded={open}
              tabIndex={hidden ? -1 : undefined}
              ref={(element) => {
                if (element === null) moreRefs.current.delete(month.key)
                else moreRefs.current.set(month.key, element)
              }}
              onClick={() => toggle(month.key)}
            >
              {open ? LESS_INFO : MORE_INFO}
              <span className={styles.sr}>{` about ${month.heading}`}</span>
            </button>
          )}
        </div>
        <div id={bodyId}>
          {open ? (
            grid(month, <caption className={styles.sr}>{`${picture.calendarHeading}, ${month.heading}`}</caption>)
          ) : month.summary === null ? null : (
            <MonthFigures summary={month.summary} laterPays={month.laterPays} />
          )}
        </div>
      </div>
    )
  }

  // The grid on screen, if any. Every other month is laid out as a grid off screen, so that the fit is read for all of
  // them, whichever month is shown.
  const gridKey = multi ? (shown.summary === null || opened.has(shown.key) ? shown.key : null) : first.key
  const measured = months.filter((month) => month.key !== gridKey)

  return (
    <div
      ref={wrapper}
      className={`${styles.wrapper} ${hidden ? styles.measuring : ''}`}
      aria-hidden={hidden || undefined}
    >
      {multi ? (
        // The heading above the months: the first month to the month of the first short day when there is one. A screen reader
        // hears to, and the page shows the arrow.
        <p className={styles.range} data-range="">
          {`${RANGE_WORDS} ${ends.first}`}
          {ends.last === null ? null : (
            <>
              <span aria-hidden="true">{' \u2192 '}</span>
              <span className={styles.sr}> to </span>
              {ends.last}
            </>
          )}
        </p>
      ) : null}
      {multi ? (
        <fieldset className={styles.bar} data-month-bar="">
          <legend className={styles.sr}>{MONTH_BAR}</legend>
          {months.map((month) => (
            <button
              key={month.key}
              type="button"
              className={styles.monthButton}
              aria-pressed={month.key === shown.key}
              tabIndex={hidden ? -1 : undefined}
              onClick={() => choose(month.key)}
            >
              {month.label}
            </button>
          ))}
        </fieldset>
      ) : null}
      {multi
        ? monthBlock(shown)
        : grid(first, <caption className={styles.caption}>{`${picture.calendarHeading}, ${ends.first}`}</caption>)}
      {measured.length === 0 ? null : (
        <div className={styles.measureOnly} aria-hidden="true">
          {measured.map((month) => (
            <table key={month.key} className={styles.table} data-measure-grid={month.key}>
              <tbody>
                {month.weeks.map((week) => (
                  <tr key={week[0]?.date}>
                    {week.map((cell) => (
                      <td key={cell.date} className={cellClass(cell, false)}>
                        <div className={cell.kind === 'day' ? styles.button : styles.plainCell}>
                          <CellBody cell={cell} />
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}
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
