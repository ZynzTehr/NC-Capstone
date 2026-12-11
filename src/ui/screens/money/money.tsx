// src/ui/screens/money/money.tsx
// The Will my money last? screen. It has no field. The calendar is a month grid of money left at the end of each day.
// From 64em the screen is two columns, as in the redesign mockup (ticket 55): the lead and the calendar, then the
// Assets tray and How long it lasts beside them, then every other section under the calendar. The three parts are in
// that page order at every width, so the screen order and the Tab order follow the page.
import { Fragment, useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { timingRequestWords } from '../../../packages/content/index'
import { CHANGE_PAY_BUTTON, PAY_DID_NOT_COME_SCREEN, payNotCountedScreen, payRuleWords } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { Eyebrow } from '../../parts/eyebrow'
import { PICTURE_STEP } from '../../parts/eyebrow-words'
import { Legend, ProjectedAmount } from '../../parts/projected-amount'
import { SideGrid } from '../../parts/side-grid'
import { PAY_NAMED, useMemory } from '../../shell/memory'
import { HelpMark } from '../../wren/help-mark'
import { helpAttr } from '../../wren/targets'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { Calendar, CalendarKey, DayList, LEGEND_ID } from './calendar'
import { codeCard } from './code-card-model'
import { CodeCardView } from './code-card'
import type { KeyFlags } from './calendar-key'
import calendarStyles from './calendar.module.css'
import { DayPanelView } from './day-panel'
import { FoodHelpSection, FoodHelpSources, useFoodFirst } from './food-help'
import styles from './money.module.css'
import { moneyPicture, type MoneyPicture, type PictureFigure } from './money-picture'
import { Tray } from './tray'

const SHOW_LIST = 'Show as a list'
const SHOW_CALENDAR = 'Show as a calendar'
const DOES_NOT_FIT = 'Showing as a list because the calendar does not fit at this text size.'

/** A label and its figure. `poster` is the lead's first figure, the large serif figure of the mockup's headline, and
 *  `lead` the lead's other figures, under their labels. */
function FigureRow(props: { figure: PictureFigure; look?: 'poster' | 'lead' }): ReactElement {
  const look = props.look === 'poster' ? ` ${styles.poster}` : props.look === 'lead' ? ` ${styles.leadRow}` : ''
  return (
    <div className={`${styles.row}${look}`}>
      <span className={styles.label}>{props.figure.label}</span>
      <ProjectedAmount money={props.figure.money} />
    </div>
  )
}

function Section(props: {
  id: string
  heading: string
  screenOnly?: boolean
  /** The heading names the section for assistive technology and is not drawn, as the mockup draws a box with no title. */
  hiddenHeading?: boolean
  children: ReactNode
}): ReactElement {
  return (
    <section
      aria-labelledby={`money-${props.id}`}
      className={props.screenOnly === true ? `${styles.section} screen-only` : styles.section}
    >
      <h2
        id={`money-${props.id}`}
        className={props.hiddenHeading === true ? `${styles.sectionHeading} ${styles.title}` : styles.sectionHeading}
      >
        {props.heading}
      </h2>
      {props.children}
    </section>
  )
}

function Lines(props: { items: string[] }): ReactElement {
  return (
    <ul className={styles.list}>
      {props.items.map((item, index) => (
        <li key={`${index}-${item}`}>{item}</li>
      ))}
    </ul>
  )
}

/** The way to ask to move or split a household payment, and the food help that follows a refusal. Not printed. */
function RequestsSection(props: { picture: MoneyPicture }): ReactElement | null {
  const { picture } = props
  const navigate = useNavigate()
  if (picture.requests.length === 0) return null
  return (
    <Section id="requests" heading={timingRequestWords.pictureHeading} screenOnly>
      <p>{timingRequestWords.pictureIntro}</p>
      {picture.requests.map((request) => (
        <div key={request.costId} className={styles.row}>
          <span className={styles.label}>
            {request.label}
            {request.tag === null ? null : ` ${request.tag}`}
          </span>
          <button
            type="button"
            className={controls.plain}
            onClick={() => navigate('request', { costId: request.costId })}
          >
            {(request.tag === null ? timingRequestWords.prepare : timingRequestWords.open).replaceAll(
              '{label}',
              request.label,
            )}
          </button>
        </div>
      ))}
      {picture.requestZero === null ? null : <p>{picture.requestZero}</p>}
      {picture.courtNote ? <p>{timingRequestWords.courtNote}</p> : null}
      {picture.foodHelp ? (
        <button type="button" className={controls.plain} onClick={() => navigate('routes')}>
          {timingRequestWords.food}
        </button>
      ) : null}
    </Section>
  )
}

/** The marks the calendar draws, so its key lists those and no others. */
function keyFlags(picture: MoneyPicture): KeyFlags {
  const cells = picture.calendar?.weeks.flat().filter((cell) => cell.kind === 'day') ?? []
  return {
    short: cells.some((cell) => cell.short),
    firstShort: cells.some((cell) => cell.firstShort),
    pay: cells.some((cell) => cell.payExpected && !cell.payCounted),
    payCounted: cells.some((cell) => cell.payCounted),
    includesPay: cells.some((cell) => cell.includesPay),
    oneOff: cells.some((cell) => cell.oneOff.length > 0 || cell.monthly.length > 0),
    backOnTrack: cells.some((cell) => cell.backOnTrack),
    monthly: cells.some((cell) => cell.monthly.length > 0),
  }
}

/** The end of the plan as a sentence in the app's own words, under the poster: its label, then its figure and, when the
 *  figure leaves something out, the lines that say what. */
function EndLine(props: { figure: PictureFigure }): ReactElement {
  return (
    <p className={styles.endLine}>
      <span className={styles.endLabel}>{props.figure.label}</span> <ProjectedAmount money={props.figure.money} />
    </p>
  )
}

const POSTER_CLASS = { date: 'posterDate', sentence: 'posterSentence', cant: 'posterCant' } as const

/** The lead, in the mockup's order (ticket 56, decision 4): a small label, the poster, the line under it, the end of the
 *  plan, the pocket that runs short first, then the caveat and the fictional note. With a first short day and every
 *  figure complete the poster is the day's date; with a figure that leaves something out the end figure stays the poster;
 *  with no short day the sentence is the poster; with nothing to tell, "I can't tell yet." is. */
function Lead(props: { picture: MoneyPicture }): ReactElement {
  const { picture } = props
  const { lead } = picture
  const navigate = useNavigate()
  return (
    <>
      <div className={styles.lead} data-lead="">
        {lead.label === null || lead.kind === 'figure' ? null : <p className={styles.hlLabel}>{lead.label}</p>}
        {lead.kind === 'figure' ? (
          <>
            <FigureRow figure={picture.end} look="poster" />
            {picture.firstShort === null ? null : <FigureRow figure={picture.firstShort} look="lead" />}
          </>
        ) : (
          <p className={styles[POSTER_CLASS[lead.kind]]}>{lead.poster}</p>
        )}
        {lead.sub === null ? null : <p className={styles.subPoster}>{lead.sub}</p>}
        {picture.leadAction === null ? null : (
          <button
            type="button"
            className={`${controls.primary} ${styles.leadButton}`}
            onClick={() => navigate('enter', { editCost: picture.leadAction?.goes === 'cash' ? 'cash' : 'new' })}
          >
            {picture.leadAction.label}
          </button>
        )}
        {lead.kind === 'figure' ? null : <EndLine figure={picture.end} />}
        {picture.pocketShort === null ? null : <FigureRow figure={picture.pocketShort} look="lead" />}
      </div>
      {picture.headlinePayNote === null ? null : (
        <p className={styles.payNote} data-headline-pay-note="">
          {picture.headlinePayNote}
        </p>
      )}
      {picture.caveat === null ? null : (
        <div className={styles.caveatRow} {...helpAttr('picture-not-all-clear')}>
          <p className={styles.caveat}>
            {picture.caveat.map((line) => (
              <span key={line} className={styles.caveatLine}>
                {line}
              </span>
            ))}
          </p>
          <HelpMark entryId="W30" term="not an all-clear" />
        </div>
      )}
      {picture.fictionalNote === null ? null : <p className={styles.note}>{picture.fictionalNote}</p>}
    </>
  )
}

/** The part of the screen that depends on the calendar: it holds the chosen day and the way it is shown, and lays out
 *  the three parts of the screen. No day is chosen when the picture opens, so the panel area opens on "How long it
 *  lasts". */
function Days(props: {
  picture: MoneyPicture
  labelOf: (id: string) => string
  lead: ReactNode
  tray: ReactNode
  rest: ReactNode
}): ReactElement {
  const { picture, labelOf, lead, tray, rest } = props
  const navigate = useNavigate()
  const memory = useMemory()
  const held = memory.subject.day
  const [selected, setSelected] = useState<string | null>(() =>
    held !== null && picture.panels.some((panel) => panel.date === held) ? held : null,
  )
  const [asList, setAsList] = useState(false)
  const [fits, setFits] = useState(true)
  // When the calendar stops fitting while focus is in it, focus goes to the line that says why the list stands in.
  const doesNotFit = useRef<HTMLParagraphElement>(null)
  const focusLine = useRef(false)
  const onFit = useCallback((next: boolean, hadFocus: boolean) => {
    if (!next && hadFocus) focusLine.current = true
    setFits(next)
  }, [])
  // A day that no longer has a panel is no choice: the area is back on "How long it lasts".
  const panel = picture.panels.find((entry) => entry.date === selected) ?? null
  const showList = asList || !fits
  const howHeading = useRef<HTMLHeadingElement>(null)
  const backToHeading = useRef(false)
  // How many times a day has been chosen, and how many of those choices have been brought into view. A choice is a change of
  // state even when it is the day already chosen, so each one is seen once and none is left over for a later render.
  const [chose, setChose] = useState(0)
  const brought = useRef(0)

  useEffect(() => {
    if (focusLine.current && !fits) {
      focusLine.current = false
      doesNotFit.current?.focus()
    }
  })

  // Where the panel is not beside the calendar (under 64em), the chosen day's panel is a screen below it, after the week sheet
  // button and Assets. Choosing a day brings the panel up and puts focus on its heading, so the choice shows. The panel's own
  // "Back to how long it lasts" is the way back. From 64em the panel is beside the grid and nothing moves (review of 2026-12-08, F-02).
  useEffect(() => {
    if (chose === brought.current) return
    brought.current = chose
    if (panel === null) return
    if (matchMedia('(min-width: 64em)').matches) return
    const heading = document.getElementById('money-day-heading')
    heading?.closest('section')?.scrollIntoView({ block: 'start' })
    heading?.focus({ preventScroll: true })
  })

  // After the way back, focus goes to the heading that replaced the day's panel. Where that heading is a screen below the grid
  // (under 64em) focus goes to the day's own button in the grid instead, which brings the calendar back into view; the area
  // still shows How long it lasts, so the label stays true (review of 2026-12-08, finding 1 of round 2).
  const backToDay = useRef<string | null>(null)
  useEffect(() => {
    if (backToHeading.current && panel === null) {
      backToHeading.current = false
      const date = backToDay.current
      backToDay.current = null
      const button =
        date === null || showList
          ? null
          : document.querySelector<HTMLButtonElement>(`table[data-month-grid] button[data-date="${date}"]`)
      if (button === null) howHeading.current?.focus()
      else button.focus()
    }
  })

  const layout = (calendar: ReactNode, panelArea: ReactNode): ReactElement => (
    <SideGrid
      top={
        <>
          {lead}
          {calendar}
          <div className={`${styles.sheetRow} screen-only`}>
            <button
              type="button"
              className={controls.primary}
              {...helpAttr('picture-sheet')}
              onClick={() => navigate('week-sheet')}
            >
              My week sheet
            </button>
          </div>
        </>
      }
      side={
        <>
          {tray}
          {panelArea}
        </>
      }
      rest={rest}
      restClassName={styles.rest}
    />
  )

  if (picture.calendar === null) {
    return layout(
      <Section id="calendar" heading={picture.calendarHeading} hiddenHeading>
        {picture.placeholder === null ? null : (
          <p className={styles.placeholder}>
            {picture.placeholderRange} {picture.placeholder}
          </p>
        )}
      </Section>,
      null,
    )
  }
  return layout(
    <section aria-labelledby="money-calendar" className={`${styles.section} ${styles.calendarCard}`}>
      <div className={styles.calendarHead}>
        <h2 id="money-calendar" className={styles.sectionHeading}>
          {picture.calendarHeading}
        </h2>
        {fits ? (
          <button
            type="button"
            className={`${controls.plain} screen-only`}
            {...helpAttr('picture-list-toggle')}
            onClick={() => setAsList(!asList)}
          >
            {asList ? SHOW_CALENDAR : SHOW_LIST}
          </button>
        ) : null}
      </div>
      {fits ? null : (
        <p ref={doesNotFit} tabIndex={-1} className="screen-only">
          {DOES_NOT_FIT}
        </p>
      )}
      <Calendar
        picture={picture}
        selected={panel?.date ?? null}
        onSelect={(date) => {
          setChose((count) => count + 1)
          setSelected(date)
        }}
        onClear={() => setSelected(null)}
        onFit={onFit}
        hidden={showList}
      />
      {showList ? (
        <DayList picture={picture} />
      ) : (
        <>
          <CalendarKey {...keyFlags(picture)} />
          <Legend id={LEGEND_ID} lines={picture.legend} className={calendarStyles.leaves} />
        </>
      )}
      {picture.payNote.length === 0 ? null : (
        <p className={styles.payNote} data-pay-note="">
          {picture.payNote.map((line) => (
            <span key={line} className={styles.caveatLine}>
              {line}
            </span>
          ))}
          {picture.payNote.includes(PAY_DID_NOT_COME_SCREEN) ? (
            <span className={`${styles.caveatLine} screen-only`}>
              <button
                type="button"
                className={controls.choice}
                onClick={() => navigate('enter', { editCost: PAY_NAMED })}
              >
                {CHANGE_PAY_BUTTON}
              </button>
            </span>
          ) : null}
        </p>
      )}
    </section>,
    <DayPanelView
      panel={panel}
      picture={picture}
      headingRef={howHeading}
      asksForDay={!showList}
      labelOf={labelOf}
      onChoose={(costId) => navigate('enter', { day: panel?.date ?? null, editCost: costId })}
      onAddCost={() => navigate('enter', { day: panel?.date ?? null, editCost: 'new' })}
      onChangePay={() => navigate('enter', { editCost: PAY_NAMED })}
      onBack={() => {
        backToHeading.current = true
        backToDay.current = matchMedia('(min-width: 64em)').matches ? null : selected
        setSelected(null)
      }}
    />,
  )
}

export function Money(): ReactElement | null {
  const navigate = useNavigate()
  const { session } = useSession()
  const picture = moneyPicture(session)
  const card = codeCard(session)
  const foodFirst = useFoodFirst()
  if (picture === null) return null
  const labelOf = (id: string): string => session.costs.find((cost) => cost.id === id)?.label ?? id

  return (
    <>
      <Eyebrow step={PICTURE_STEP} />
      <ScreenHeading className={styles.title}>Will my money last?</ScreenHeading>
      <Days
        picture={picture}
        labelOf={labelOf}
        lead={<Lead picture={picture} />}
        tray={<Tray picture={picture} />}
        rest={
          <>
            {foodFirst ? <FoodHelpSection /> : null}
            {picture.unresolved.length > 0 ? (
              <Section id="unresolved" heading="Payment method unresolved">
                <Lines items={picture.unresolved} />
                <p>These costs are counted in the figures above. No pocket is shown to pay them yet.</p>
              </Section>
            ) : null}

            <Section id="pockets" heading={picture.pocketsHeading}>
              <dl className={styles.rows}>
                {picture.pockets.map((pocket) => (
                  <div key={pocket.label} className={styles.dlRow}>
                    <dt>{pocket.label}</dt>
                    <dd>
                      <ProjectedAmount money={pocket.money} />
                    </dd>
                  </div>
                ))}
              </dl>
            </Section>

            {picture.owedLater.length > 0 ? (
              <Section id="owed" heading="Owed later">
                <Lines items={picture.owedLater} />
              </Section>
            ) : null}

            {picture.unscheduled.length > 0 ? (
              <Section id="undated" heading="No date yet">
                <Lines items={picture.unscheduled} />
              </Section>
            ) : null}

            <RequestsSection picture={picture} />

            <Section id="pay" heading="Expected pay">
              {picture.pay.map((block, index) => (
                <Fragment key={`${index}-${block.heading ?? ''}`}>
                  {block.heading === null ? null : <h3 className={styles.payHeading}>{block.heading}</h3>}
                  <Lines items={block.lines} />
                </Fragment>
              ))}
              <p>{payRuleWords.lead}</p>
              <ul className={styles.ruleList}>
                {payRuleWords.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {picture.payNote.includes(payNotCountedScreen) ? null : <p>{payRuleWords.others}</p>}
            </Section>

            {foodFirst ? null : <FoodHelpSection />}

            {card === null ? null : <CodeCardView card={card} />}

            <div data-picture-actions="">
              <section aria-labelledby="money-next" className={`${styles.next} screen-only`}>
                <div>
                  <h2 id="money-next" className={styles.nextHeading}>
                    Next step
                  </h2>
                  <p className={styles.nextLine}>
                    See the official ways to apply for food assistance. This step asks no money questions.
                  </p>
                </div>
                <div className={`${styles.nextButtons} screen-only`}>
                  <button
                    type="button"
                    className={controls.choice}
                    {...helpAttr('picture-food')}
                    onClick={() => navigate('routes')}
                  >
                    Start food assistance
                  </button>
                </div>
              </section>
              <div className={`${styles.linkRow} screen-only`}>
                <button
                  type="button"
                  className={controls.plain}
                  onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
                >
                  Print a blank week sheet
                </button>
                <button
                  type="button"
                  className={`${controls.plain} screen-only`}
                  {...helpAttr('picture-update')}
                  onClick={() => navigate('update')}
                >
                  Update from today
                </button>
                <button
                  type="button"
                  className={`${controls.plain} screen-only`}
                  {...helpAttr('picture-record')}
                  onClick={() => navigate('record')}
                >
                  Record what happened
                </button>
                <button
                  type="button"
                  className={controls.plain}
                  {...helpAttr('picture-change')}
                  onClick={() => navigate('enter')}
                >
                  Change my money and costs
                </button>
                <button type="button" className={controls.plain} onClick={() => navigate('start')}>
                  Back to start
                </button>
              </div>
            </div>

            <FoodHelpSources />
          </>
        }
      />
    </>
  )
}
