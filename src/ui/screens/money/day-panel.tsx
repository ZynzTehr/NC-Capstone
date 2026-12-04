// src/ui/screens/money/day-panel.tsx
// The selected day: its money left (available, debits and leftover) and its itemized debits. A polite live region, so a change of day is announced once.
import type { ReactElement } from 'react'
import { DaggerFigure } from '../../parts/projected-amount'
import styles from './day-panel.module.css'
import { PAY_EXPECTED_TAG, type DayPanel } from './money-picture'

export const CHOOSE_WORDS = 'Choose cash or card'
export const MONEY_AVAILABLE = 'Money available'
export const DEBITS = 'Debits'
export const MONEY_LEFTOVER = 'Money leftover'
const PAY_NOT_COUNTED = 'Expected pay is not in any figure on this page.'

export function DayPanelView(props: {
  panel: DayPanel | null
  labelOf: (costId: string) => string
  onChoose: (costId: string) => void
}): ReactElement {
  const { panel, labelOf, onChoose } = props
  return (
    <section className={styles.panel} aria-labelledby="money-day-heading" data-day-panel="">
      <div aria-live="polite" aria-atomic="true">
        {panel === null ? null : (
          <>
            <h2 id="money-day-heading" className={styles.heading}>
              {panel.heading}
            </h2>
            {panel.afterPlan === null ? null : <p className={styles.after}>{panel.afterPlan}</p>}
            <h3 className={styles.subHeading}>Money left</h3>
            <dl className={styles.money}>
              <div className={styles.moneyRow}>
                <dt>{MONEY_AVAILABLE}</dt>
                <dd>
                  <DaggerFigure money={panel.moneyAvailable} className={styles.lineFigure} />
                </dd>
              </div>
              <div className={styles.moneyRow}>
                <dt>{DEBITS}</dt>
                <dd>
                  <DaggerFigure money={panel.debitsTotal} className={styles.lineFigure} />
                </dd>
              </div>
              <div className={styles.moneyRow}>
                <dt>{MONEY_LEFTOVER}</dt>
                <dd>
                  <DaggerFigure money={panel.moneyLeft} className={styles.moneyFigure} />
                </dd>
              </div>
            </dl>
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
                <p className={styles.payTag}>{PAY_EXPECTED_TAG}.</p>
                <ul className={styles.debits}>
                  {panel.pay.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <p>{PAY_NOT_COUNTED}</p>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
