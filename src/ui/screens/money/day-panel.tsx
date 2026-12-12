// src/ui/screens/money/day-panel.tsx
// The area beside the calendar. With no day chosen it shows "How long it lasts" and a line that asks for a day. With a
// day chosen it shows that day: its money left (available, debits and leftover) and its itemized debits, under a way back.
// A polite live region holds both, so a change is announced once.
import { Fragment, type ReactElement, type Ref } from 'react'
import { CHANGE_PAY_BUTTON, howLongHeading } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import { helpAttr } from '../../wren/targets'
import styles from './day-panel.module.css'
import {
  PAY_EXPECTED_COUNTED_TAG,
  PAY_EXPECTED_TAG,
  type DayPanel,
  type PayBlock,
  type MoneyPicture,
  type PictureFigure,
} from './money-picture'

export const CHOOSE_WORDS = 'Choose cash or card'
export const MONEY_AVAILABLE = 'Money available'
export const DEBITS = 'Debits'
export const MONEY_LEFTOVER = 'Money leftover'
export const CHOOSE_A_DAY = 'Choose a day on the calendar to see its money and costs.'
export const BACK_TO_HOW_LONG = 'Back to how long it lasts'
export const ADD_ON_THIS_DAY = 'Add a cost on this day'
export const HOW_LONG_LEGEND_ID = 'money-howlong-legend'
const PAY_NOT_COUNTED = 'This pay is not in any figure.'

function PayLines(props: { block: PayBlock }): ReactElement {
  return (
    <ul className={styles.debits}>
      {props.block.lines.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  )
}

function FigureRow(props: { figure: PictureFigure }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.figure.label}</span>
      <ProjectedAmount money={props.figure.money} />
    </div>
  )
}

/** How long my money lasts, in the words the week sheet prints too. The legend and the line that asks for a day come after it. */
function HowLongView(props: {
  picture: MoneyPicture
  headingRef: Ref<HTMLHeadingElement>
  asksForDay: boolean
}): ReactElement {
  const { picture, headingRef, asksForDay } = props
  const how = picture.howLong
  return (
    <>
      <section className={styles.panel} aria-labelledby="money-howlong" {...helpAttr('picture-howlong')}>
        <h2 id="money-howlong" ref={headingRef} tabIndex={-1} className={styles.heading}>
          {howLongHeading}
        </h2>
        {how.partialNote === null ? null : <p>{how.partialNote}</p>}
        <p className={styles.covers}>{how.covers}</p>
        {how.runsShort === null ? null : <p className={styles.runs}>{how.runsShort}</p>}
        {how.carryClause === null ? null : <p>{how.carryClause}</p>}
        {picture.firstShortAfterPlan === null ? null : <FigureRow figure={picture.firstShortAfterPlan} />}
        {how.pocketAfterPlan === null || picture.end === null ? null : (
          <FigureRow
            figure={{
              label: `${how.pocketAfterPlan.label}: ${how.pocketAfterPlan.date}`,
              money: how.pocketAfterPlan.money,
            }}
          />
        )}
      </section>
      <Legend id={HOW_LONG_LEGEND_ID} lines={picture.howLongLegend} />
      {asksForDay ? <p className={`${styles.ask} screen-only`}>{CHOOSE_A_DAY}</p> : null}
    </>
  )
}

/** "Day 11, Fri Dec 11" as its two parts: the day's number and its date. */
function splitHeading(heading: string): { number: string; date: string } | null {
  const found = /^(Day \d+), (.+)$/.exec(heading)
  return found?.[1] === undefined || found[2] === undefined ? null : { number: found[1], date: found[2] }
}

/** The chosen day's panel, under a way back. Its heading is the date with "Day N" beside it, as the mockup draws it, and
 *  its name is the words the picture has always used. A figure that changes with the day does not flash (ticket 56). */
function DayView(props: {
  panel: DayPanel
  labelOf: (costId: string) => string
  onChoose: (costId: string) => void
  onAddCost: () => void
  onChangePay: () => void
  onBack: () => void
}): ReactElement {
  const { panel, labelOf, onChoose, onAddCost, onChangePay, onBack } = props
  const parts = splitHeading(panel.heading)
  return (
    <section className={styles.panel} aria-labelledby="money-day-heading" data-day-panel="">
      <button type="button" className={`${controls.plain} ${styles.back}`} onClick={onBack}>
        {BACK_TO_HOW_LONG}
      </button>
      <h2 id="money-day-heading" className={styles.heading} aria-label={panel.heading} tabIndex={-1}>
        {parts === null ? (
          panel.heading
        ) : (
          <>
            <span>{parts.date}</span> <span className={styles.dayNumber}>{parts.number}</span>
          </>
        )}
      </h2>
      <h3 className={styles.subHeading}>Money left</h3>
      <dl className={styles.money}>
        <div className={styles.moneyRow}>
          <dt>{MONEY_AVAILABLE}</dt>
          <dd>
            <DaggerFigure money={panel.moneyAvailable} className={styles.lineFigure} />
          </dd>
        </div>
        {panel.payCredit === null ? null : (
          <div className={`${styles.moneyRow} ${styles.creditRow}`} data-pay-credit="">
            <dt>{panel.payCredit.label}</dt>
            <dd>
              <span className={styles.lineFigure}>{panel.payCredit.text}</span>
            </dd>
          </div>
        )}
        <div className={styles.moneyRow}>
          <dt>{DEBITS}</dt>
          <dd>
            <DaggerFigure money={panel.debitsTotal} className={styles.lineFigure} />
          </dd>
        </div>
        <div
          className={`${styles.moneyRow} ${panel.includesPay ? styles.band : ''}`}
          data-pay-band={panel.includesPay ? '' : undefined}
        >
          <dt>{MONEY_LEFTOVER}</dt>
          <dd>
            <DaggerFigure money={panel.moneyLeft} className={styles.moneyFigure} />
          </dd>
        </div>
      </dl>
      {panel.payNote === null ? null : (
        <p className={styles.payNote} data-pay-note="">
          {panel.payNote}
          <button type="button" className={`${controls.choice} screen-only`} onClick={onChangePay}>
            {CHANGE_PAY_BUTTON}
          </button>
        </p>
      )}
      {panel.ringNote === null ? null : <p className={styles.ringNote}>{panel.ringNote}</p>}
      <h3 className={styles.subHeading}>Debits</h3>
      <p className={styles.gloss}>(Money leaving on this day)</p>
      {panel.noCosts === null ? (
        <ul className={styles.debits}>
          {panel.debits.map((debit) => (
            <li key={debit.key}>
              <span>{debit.text}</span>
              {debit.link ? (
                <button
                  type="button"
                  className={styles.choose}
                  aria-label={`${CHOOSE_WORDS} for ${labelOf(debit.costId)}`}
                  onClick={() => onChoose(debit.costId)}
                >
                  {CHOOSE_WORDS}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>{panel.noCosts}</p>
      )}
      {panel.pay === null ? null : (
        <div className={styles.pay}>
          {/* A day on which one income counts and another does not tags each income and says so for the one left out. */}
          {panel.payCounts.includes(true) && panel.payCounts.includes(false) ? (
            panel.pay.map((block, index) => (
              <Fragment key={`${index}-${block.heading ?? ''}`}>
                <p className={styles.payTag}>
                  {panel.payCounts[index] === true ? PAY_EXPECTED_COUNTED_TAG : PAY_EXPECTED_TAG}.
                </p>
                {block.heading === null ? null : <h3 className={styles.payHeading}>{block.heading}</h3>}
                <PayLines block={block} />
                {panel.payCounts[index] === true ? null : <p>{PAY_NOT_COUNTED}</p>}
              </Fragment>
            ))
          ) : (
            <>
              <p className={styles.payTag}>{panel.payTag ?? PAY_EXPECTED_TAG}.</p>
              {panel.pay.map((block, index) => (
                <Fragment key={`${index}-${block.heading ?? ''}`}>
                  {block.heading === null ? null : <h3 className={styles.payHeading}>{block.heading}</h3>}
                  <PayLines block={block} />
                </Fragment>
              ))}
              {panel.payCredit === null ? <p>{PAY_NOT_COUNTED}</p> : null}
            </>
          )}
        </div>
      )}
      <button type="button" className={`${controls.choice} ${styles.addCost}`} onClick={onAddCost}>
        {ADD_ON_THIS_DAY}
      </button>
    </section>
  )
}

/** The panel area: "How long it lasts" while no day is chosen, the chosen day's panel after. `asksForDay` is false while
 *  the days show as a list, which has nothing to choose. */
export function DayPanelView(props: {
  panel: DayPanel | null
  picture: MoneyPicture
  headingRef: Ref<HTMLHeadingElement>
  asksForDay: boolean
  labelOf: (costId: string) => string
  onChoose: (costId: string) => void
  /** Opens Enter with an added cost: one day chosen and this day filled in. */
  onAddCost: () => void
  /** Opens Enter at its Pay I expect part. */
  onChangePay: () => void
  onBack: () => void
}): ReactElement {
  const { panel, picture, headingRef, asksForDay, labelOf, onChoose, onAddCost, onChangePay, onBack } = props
  return (
    <div aria-live="polite" aria-atomic="true">
      {panel === null ? (
        <HowLongView picture={picture} headingRef={headingRef} asksForDay={asksForDay} />
      ) : (
        <DayView
          panel={panel}
          labelOf={labelOf}
          onChoose={onChoose}
          onAddCost={onAddCost}
          onChangePay={onChangePay}
          onBack={onBack}
        />
      )}
    </div>
  )
}
