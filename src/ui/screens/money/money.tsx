// src/ui/screens/money/money.tsx
// The Will my money last? screen. It is read-only and has no field.
import type { ReactElement, ReactNode } from 'react'
import { howLongCarriedHeading, howLongHeading } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { ProjectedAmount } from '../../parts/projected-amount'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import styles from './money.module.css'
import { moneyPicture, type PictureFigure } from './money-picture'

function FigureRow(props: { figure: PictureFigure }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.figure.label}</span>
      <ProjectedAmount money={props.figure.money} />
    </div>
  )
}

function TextRow(props: { label: string; text: string }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.label}</span>
      <span className={styles.text}>{props.text}</span>
    </div>
  )
}

function Section(props: { id: string; heading: string; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`money-${props.id}`} className={styles.section}>
      <h2 id={`money-${props.id}`} className={styles.sectionHeading}>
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

export function Money(): ReactElement | null {
  const navigate = useNavigate()
  const { session } = useSession()
  const picture = moneyPicture(session)
  if (picture === null) return null

  return (
    <>
      <ScreenHeading>Will my money last?</ScreenHeading>
      {picture.fictionalNote === null ? null : <p className={styles.note}>{picture.fictionalNote}</p>}
      <p>{picture.planLine}</p>

      <div className={styles.lead}>
        <FigureRow figure={picture.end} />
        {picture.firstShort === null ? (
          picture.noShortLine === null ? null : (
            <p>{picture.noShortLine}</p>
          )
        ) : (
          <FigureRow figure={picture.firstShort} />
        )}
        {picture.pocketShort === null ? null : <FigureRow figure={picture.pocketShort} />}
      </div>

      <Section id="howlong" heading={howLongHeading}>
        {/* The note and the lines no figure row carries are read before the answer. */}
        {picture.howLong.partialNote === null ? null : <p>{picture.howLong.partialNote}</p>}
        {picture.howLong.leftOut.length > 0 ? <Lines items={picture.howLong.leftOut} /> : null}
        <p>{picture.howLong.answer}</p>
        {picture.howLong.firstShortAfterPlan === null ? null : (
          <FigureRow
            figure={{
              label: `${picture.howLong.firstShortAfterPlan.label}: ${picture.howLong.firstShortAfterPlan.date}`,
              money: picture.howLong.firstShortAfterPlan.money,
            }}
          />
        )}
        {picture.howLong.pocketAfterPlan === null ? null : (
          <FigureRow
            figure={{
              label: `${picture.howLong.pocketAfterPlan.label}: ${picture.howLong.pocketAfterPlan.date}`,
              money: picture.howLong.pocketAfterPlan.money,
            }}
          />
        )}
        {picture.howLong.carried.length > 0 ? (
          <>
            <p>{howLongCarriedHeading}</p>
            <Lines items={picture.howLong.carried.map((cost) => `${cost.label}: ${cost.value}`)} />
          </>
        ) : null}
        {picture.howLong.counting === null ? null : <p>{picture.howLong.counting}</p>}
      </Section>

      {picture.unresolved.length > 0 ? (
        <Section id="unresolved" heading="Payment method unresolved">
          <Lines items={picture.unresolved} />
          <p>These costs are counted in the figures above. No pocket is shown to pay them yet.</p>
        </Section>
      ) : null}

      <Section id="counted" heading="Money counted">
        <p>{picture.countedLabel}</p>
        <TextRow label="Cash" text={picture.cash} />
        <TextRow label="Card" text={picture.card} />
        {picture.cardAccess === null ? null : <p>{picture.cardAccess}</p>}
        {picture.withdrawalsNotCounted.length > 0 ? <Lines items={picture.withdrawalsNotCounted} /> : null}
        <div className={styles.row}>
          <span className={styles.label}>Usable total</span>
          <ProjectedAmount money={picture.usableTotal} />
        </div>
      </Section>

      <Section id="costs" heading="Costs listed">
        <Lines items={picture.costs} />
      </Section>

      <Section id="pockets" heading="Cash and card">
        {picture.pockets.map((pocket) => (
          <FigureRow key={pocket.label} figure={pocket} />
        ))}
      </Section>

      <Section id="days" heading="Day by day">
        <table className={styles.table}>
          <caption className={styles.caption}>Money left at the end of each day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col" className={styles.amountColumn}>
                Money left
              </th>
            </tr>
          </thead>
          <tbody>
            {picture.days.map((day) => (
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

      <Section id="pay" heading="Expected pay, not counted">
        <Lines items={picture.pay} />
        <p>Expected pay is not in any figure on this page.</p>
      </Section>

      <p className={styles.closing}>These figures cover the listed costs only. They are not an all-clear.</p>

      <button type="button" className={controls.primary} onClick={() => navigate('week-sheet')}>
        My week sheet
      </button>
      <button
        type="button"
        className={controls.plain}
        onClick={() => navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })}
      >
        Print a blank week sheet
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
        Change my money and costs
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        Back to start
      </button>
    </>
  )
}
