// src/ui/screens/money/calendar.tsx
// The month calendar of the money picture: a real table, one button a day, one Tab stop and the arrow keys. When its
// cells cannot hold their figures at the width or text size in use, the screen shows the list instead.
import { useCallback, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { addDays, monthName, PAY_COUNTED_LABEL, type GridCell } from '../../../packages/domain'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import { HelpMark } from '../../wren/help-mark'
import { helpAttr, type TargetId } from '../../wren/targets'
import controls from '../../parts/controls.module.css'
import styles from './calendar.module.css'
import { growSteps } from './cell-height'
import { keyEntries, type KeyFlags, type KeyMark } from './calendar-key'
import { cellEnv, watchRing } from './ring-watch'
import { DEBITS, MONEY_AVAILABLE, MONEY_LEFTOVER } from './day-panel'
import type { MoneyPicture, MonthSummary, PictureMonth } from './money-picture'

const LARGE_TEXT_PX = 24
export const LEGEND_ID = 'money-calendar-legend'
const WEEKDAYS = [
  ['Sun', 'Sunday', 'S'],
  ['Mon', 'Monday', 'M'],
  ['Tue', 'Tuesday', 'T'],
  ['Wed', 'Wednesday', 'W'],
  ['Thu', 'Thursday', 'T'],
  ['Fri', 'Friday', 'F'],
  ['Sat', 'Saturday', 'S'],
] as const

/** How much of a card a figure needs, in em, at about 0.62 em a character and 0.32 em for a comma or dot (with a margin over the
 *  system font's digits). Short figures keep full size; longer ones (4+ digits or cents like −$1,282.98) scale to stay inside
 *  their card on both desktop and phone so the calendar stays whole. */
function figureSize(figure: string): string {
  const narrow = figure.split(/[,.]/).length - 1
  const em = (figure.length - narrow) * 0.62 + narrow * 0.32
  if (em <= 3.1) return ''
  if (em <= 3.5) return styles.figureMid ?? ''
  if (em <= 4.3) return styles.figureLong ?? ''
  return styles.figureExtra ?? ''
}

/** The marks of the key that Wren points at (ticket 58). */
const KEY_HELP: Partial<Record<KeyMark, TargetId>> = {
  short: 'picture-key-short',
  pay: 'picture-key-pay',
  payCounted: 'picture-key-pay',
  backOnTrack: 'picture-back-on-track',
}

/** Wren's "Show me" for Pay expected needs one element with the id: the counted entry takes it, and the not-counted entry
 *  only when no counted entry is drawn. */
function keyHelp(mark: KeyMark, bothPayEntries: boolean): { 'data-help'?: TargetId } {
  if (mark === 'pay' && bothPayEntries) return {}
  const target = KEY_HELP[mark]
  return target === undefined ? {} : helpAttr(target)
}

export function CalendarKey(props: KeyFlags): ReactElement | null {
  const entries = keyEntries(props)
  if (entries.length === 0) return null
  const bothPayEntries =
    entries.some((entry) => entry.mark === 'pay') && entries.some((entry) => entry.mark === 'payCounted')
  return (
    <ul className={styles.key} aria-label="Key to the calendar">
      {entries.map(({ word, mark }) => (
        <li key={word} {...keyHelp(mark, bothPayEntries)}>
          <span className={`${styles.swatch} ${styles[mark]}`} aria-hidden="true" />
          {word}
          {mark === 'short' ? <HelpMark entryId="W27" term="short" /> : null}
        </li>
      ))}
    </ul>
  )
}

const GROW_CLASSES: readonly (string | undefined)[] = [
  styles.grow1,
  styles.grow2,
  styles.grow3,
  styles.grow4,
  styles.grow5,
  styles.grow6,
  styles.grow7,
  styles.grow8,
  styles.grow9,
  styles.grow10,
  styles.grow11,
  styles.grow12,
  styles.grow13,
  styles.grow14,
]

function cellClass(cell: GridCell, selected: boolean, plain: boolean): string {
  const parts = [styles.cell]
  if (cell.kind !== 'day') parts.push(styles.muted)
  else parts.push(styles.day)
  if (plain) parts.push(styles.plain)
  if (cell.short) parts.push(styles.short)
  if (cell.firstShort) parts.push(styles.firstShort)
  if (cell.payExpected) parts.push(styles.pay)
  if (cell.payCounted) parts.push(styles.paid)
  if (cell.includesPay) parts.push(styles.paidBar)
  if (cell.payExpected && cell.short) parts.push(styles.tall)
  const grow = growSteps(cell)
  const growClass = grow > 0 ? GROW_CLASSES[grow - 1] : undefined
  if (growClass !== undefined) parts.push(growClass)
  if (cell.listedCount >= CROWDED_FROM) parts.push(styles.crowded)
  if (cell.listedCount === 1) parts.push(styles.oneCost)
  if (cell.backOnTrack) parts.push(styles.hasRing)
  if (cell.planEnd) parts.push(styles.planEnd)
  if (selected) parts.push(styles.selected)
  return parts.join(' ')
}

/** A day with no one-off or monthly cost and not short: its figure sits in the middle of the card. */
const isPlain = (cell: GridCell): boolean =>
  cell.kind === 'day' && cell.oneOff.length === 0 && cell.monthly.length === 0 && !cell.short

const SHORT_WORD = ' short'

/** A day that lists this many costs or more shows one count line in place of their names on a phone; three or more show it
 *  at every width, because two lines of names are all a wide cell holds (ticket 63, X15). */
const CROWDED_FROM = 2
const WIDE_NAMES_UP_TO = 2

/** The count line of a crowded day: '3 costs −$60', or '3 costs' when any amount is not known. */
function CountLine(props: { count: number; total: string | null }): ReactElement {
  const longTotal = props.total !== null && figureSize(props.total) === (styles.figureExtra ?? '')
  return (
    <span className={styles.countText} data-count-line="">
      <span className={styles.countName}>{`${props.count} costs`}</span>
      {props.total === null ? null : (
        <>
          {' '}
          <span className={`${styles.countAmount} ${longTotal ? (styles.countLong ?? '') : ''}`} data-fit="">
            {props.total}
          </span>
        </>
      )}
    </span>
  )
}

/** A known cost's line split into its name and its amount, so a long name can be cut short and the amount, a money figure,
 *  never is. A line with an amount that is not known is not split: it is one line, cut short with an ellipsis as a whole. */
function splitCost(text: string): { name: string; amount: string } | null {
  const known = /^(.*?) ([\u2212]\$[^ ]+)$/.exec(text)
  if (known?.[1] !== undefined && known[2] !== undefined) return { name: known[1], amount: known[2] }
  return null
}

function CostLine(props: { text: string }): ReactElement {
  const parts = splitCost(props.text)
  if (parts === null) return <span className={styles.oneOffWhole}>{props.text}</span>
  return (
    <span className={styles.oneOffText}>
      <span className={styles.oneOffName}>{parts.name}</span>
      <span className={styles.oneOffAmount} data-fit="">
        {parts.amount}
      </span>
    </span>
  )
}

/** A day's date as the grid wrote it, with the month in front only when it has none: the first of a month already reads
 *  "Nov 1". */
const withMonth = (cell: GridCell): string =>
  /^\d+$/.test(cell.dateText) ? `${monthName(cell.date)} ${cell.dateText}` : cell.dateText

/** `dayNumber` is "Day N" on the first plan day of a week; `monthPrefix` puts the month on the first day of the grid when it
 *  is outside the plan. */
function CellBody(props: { cell: GridCell; dayNumber: string | null; monthPrefix: boolean }): ReactElement {
  const { cell, dayNumber, monthPrefix } = props
  const listed = [...cell.oneOff, ...cell.monthly]
  // The figure of a short day reads "−$7 short": the figure on its line, the word on the next, so the word never wraps.
  const short = cell.short && cell.figure !== null && cell.figure.figure.endsWith(SHORT_WORD)
  const money =
    cell.figure === null || !short
      ? cell.figure
      : { ...cell.figure, figure: cell.figure.figure.slice(0, -SHORT_WORD.length) }
  return (
    <span className={styles.inner} data-cell-inner="" aria-hidden={cell.kind === 'day' ? true : undefined}>
      <span className={styles.top}>
        <span className={styles.date} data-cell-date="" data-fit="">
          {monthPrefix ? withMonth(cell) : cell.dateText}
        </span>
        {dayNumber === null ? null : <span className={styles.dayNumber}>{dayNumber}</span>}
      </span>
      {listed.length > 0 ? (
        // Under the date, with a line between the label and the figure. The button's name already says the same words.
        <>
          {cell.listedCount > WIDE_NAMES_UP_TO ? (
            <span className={styles.oneOff}>
              <CountLine count={cell.listedCount} total={cell.listedTotal} />
            </span>
          ) : (
            <>
              <span className={`${styles.oneOff} ${cell.listedCount >= CROWDED_FROM ? styles.wideNames : ''}`}>
                {listed.map((text) => (
                  <CostLine key={text} text={text} />
                ))}
              </span>
              {cell.listedCount >= CROWDED_FROM ? (
                <span className={`${styles.oneOff} ${styles.phoneCount}`}>
                  <CountLine count={cell.listedCount} total={cell.listedTotal} />
                </span>
              ) : null}
            </>
          )}
          <span className={styles.rule} data-one-off-rule="" />
        </>
      ) : null}
      {money === null ? null : (
        <span className={styles.middle} data-cell-middle="">
          {cell.firstShort ? <Ring /> : null}
          <span data-fit="">
            <DaggerFigure money={money} className={`${styles.figureText} ${figureSize(money.figure)}`} />
          </span>
          {short ? (
            <span className={styles.word} data-fit="">
              short
            </span>
          ) : null}
        </span>
      )}
      {cell.payExpected ? (
        <span className={`${styles.tag} ${cell.payCounted ? styles.tagCounted : ''}`} data-fit="" data-pay-chip="">
          <span className={styles.tagLong}>{cell.payCounted ? 'Pay, counted' : 'Pay expected, not counted'}</span>
          <span className={styles.tagShort}>{cell.payCounted ? 'Counted' : 'Pay, not counted'}</span>
          <span className={styles.tagTiny}>Pay</span>
        </span>
      ) : null}
      {cell.includesPay && !cell.payCounted ? (
        <span className={styles.withPay} data-with-pay="">
          With pay
        </span>
      ) : null}
      {cell.planEnd ? <span className={styles.endBar}>Plan ends</span> : null}
    </span>
  )
}

/** The pencil ring of the first short day, the mockup's hand-drawn loop round the figure and the word, spilling past the
 *  cell. It is drawn on top of the hatch, the double border and the word short, which say the same without colour, and it
 *  is hidden from assistive technology: the day's name already says first short day. At Full it is held undrawn until its
 *  day has faded in and is on screen, then draws (ticket 61, stage 3c); the cell is watched until then and on leaving. */
function Ring(): ReactElement {
  const svg = useRef<SVGSVGElement>(null)
  useLayoutEffect(() => {
    const cell = svg.current?.closest('td')
    return cell === null || cell === undefined ? undefined : watchRing(cellEnv(cell))
  }, [])
  return (
    <svg
      ref={svg}
      className={styles.ring}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={styles.ringPath}
        pathLength={1}
        d="M18 8 C 48 -2, 90 4, 97 30 C 104 60, 90 94, 54 98 C 20 102, 0 82, 3 52 C 5 30, 12 14, 36 6"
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
const PLAN_ENDS_NAME = ', plan ends'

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
        {summary.credits === null ? null : (
          <div className={`${styles.summaryRow} ${styles.summaryCredit}`} data-month-credit="">
            <dt>{PAY_COUNTED_LABEL}</dt>
            <dd>
              <span className={styles.summaryFigure}>{summary.credits}</span>
            </dd>
          </div>
        )}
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
    // A cell that needs more room than it has: the date, the figure, the word short or the Pay chip reaches past the cell's
    // inside. A one-off cost's name, or a whole line whose amount is not known, is cut short with an ellipsis, so it never
    // widens the cell, but a known amount is a figure and is never cut, so it counts. The pencil ring spills by design. Every month counts, the months shown as a summary too (each is laid out off screen),
    // so opening a month never changes the answer.
    const crowded = [...root.querySelectorAll<HTMLElement>('[data-cell-inner]')].some((inner) => {
      const box = inner.getBoundingClientRect()
      return [...inner.querySelectorAll<HTMLElement>('[data-fit]')].some((part) => {
        const rect = part.getBoundingClientRect()
        return rect.width > 0 && (rect.right > box.right + 1 || rect.left < box.left - 1)
      })
    })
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

  const grid = (month: PictureMonth, caption: ReactNode, name: string): ReactElement => {
    const active = stopOf(month)
    // Each plan day inks in 14 milliseconds after the one before it, from the first plan day of the grid.
    let drawn = 0
    return (
      <table
        className={styles.table}
        aria-label={name}
        aria-describedby={picture.legend.length > 0 ? LEGEND_ID : undefined}
        data-month-grid={month.key}
      >
        {caption}
        <thead>
          <tr>
            {WEEKDAYS.map(([short, long, initial]) => (
              <th key={short} scope="col" className={styles.weekday}>
                <span className={styles.full} aria-hidden="true">
                  {short}
                </span>
                <span className={styles.sr}>{long}</span>
                <span className={styles.initial} aria-hidden="true">
                  {initial}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {month.weeks.map((week, weekIndex) => {
            // "Day N" stands on the first plan day of each week, the first of them being Day 1 when the week begins mid-week.
            const firstDay = week.findIndex((cell) => cell.kind === 'day')
            return (
              <tr key={week[0]?.date}>
                {week.map((cell, index) => {
                  const own = cell.kind === 'day' && cell.date === selected
                  const dayNumber = index === firstDay && cell.day !== null ? `Day ${cell.day}` : null
                  const monthPrefix = weekIndex === 0 && index === 0 && cell.kind !== 'day'
                  const delay = cell.kind === 'day' ? drawn++ : 0
                  return (
                    <td
                      key={cell.date}
                      className={cellClass(cell, own, isPlain(cell))}
                      {...(cell.firstShort ? helpAttr('picture-first-short') : {})}
                      ref={(element) => element?.style.setProperty('--i', String(delay))}
                    >
                      {cell.kind === 'day' ? (
                        <button
                          type="button"
                          className={styles.button}
                          data-date={cell.date}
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
                          <span className={styles.sr}>
                            {cell.planEnd ? `${cell.name}${PLAN_ENDS_NAME}` : cell.name}
                          </span>
                          <CellBody cell={cell} dayNumber={dayNumber} monthPrefix={false} />
                        </button>
                      ) : (
                        <div className={styles.plainCell}>
                          <CellBody cell={cell} dayNumber={null} monthPrefix={monthPrefix} />
                        </div>
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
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
            grid(
              month,
              <caption className={styles.sr}>{month.heading}</caption>,
              `${picture.calendarHeading}, ${month.heading}`,
            )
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
        : grid(
            first,
            <caption className={styles.caption}>{ends.first}</caption>,
            `${picture.calendarHeading}, ${ends.first}`,
          )}
      {measured.length === 0 ? null : (
        <div className={styles.measureOnly} aria-hidden="true">
          {measured.map((month) => (
            <table key={month.key} className={styles.table} data-measure-grid={month.key}>
              <tbody>
                {month.weeks.map((week) => (
                  <tr key={week[0]?.date}>
                    {week.map((cell) => (
                      <td key={cell.date} className={cellClass(cell, false, isPlain(cell))}>
                        <div className={cell.kind === 'day' ? styles.button : styles.plainCell}>
                          <CellBody cell={cell} dayNumber={null} monthPrefix={false} />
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
      <caption className={styles.sr}>{picture.calendarHeading}</caption>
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
          <tr key={day.label} className={day.money.figure.endsWith(SHORT_WORD) ? styles.shortRow : undefined}>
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
