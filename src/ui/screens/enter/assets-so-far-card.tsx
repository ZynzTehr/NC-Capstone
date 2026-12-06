// src/ui/screens/enter/assets-so-far.tsx
// "Assets so far": a card on a wide screen and a one-line strip that opens on a phone. It reads the draft and the
// session, so it can never state a figure the picture will not show.
import { useState, type ReactElement } from 'react'
import { useFlash } from '../../parts/flash'
import { DaggerFigure, Legend } from '../../parts/projected-amount'
import type { AssetsSoFar } from './assets-so-far'
import styles from './assets-card.module.css'

const CARD_ID = 'enter-assets-card'
export const LEGEND_ID = 'enter-assets-legend'

export function AssetsSoFarView(props: { card: AssetsSoFar }): ReactElement {
  const { card } = props
  const [open, setOpen] = useState(false)
  // A figure that changes in place flashes once, as in the redesign mockup (ticket 55), only when motion is allowed.
  const flashCash = useFlash(card.cash)
  const flashCard = useFlash(card.card)
  const flashUsable = useFlash(card.usable === null ? '' : `${card.usable.figure}${card.dagger ? '†' : ''}`)
  return (
    <>
      <div className={styles.strip}>
        <button
          type="button"
          className={styles.stripButton}
          aria-expanded={open}
          aria-controls={CARD_ID}
          onClick={() => setOpen(!open)}
        >
          <span className={styles.stripText}>{card.strip}</span>
          <span className={styles.caret} aria-hidden="true">
            {open ? '▴' : '▾'}
          </span>
          <span className={styles.sr}>
            {card.legend.map((line) => `, ${line}`).join('')}
            {open ? ', Hide assets so far' : ', Show assets so far'}
          </span>
        </button>
      </div>
      <section id={CARD_ID} aria-label={card.heading} className={`${styles.card} ${open ? styles.open : ''}`}>
        <h2 className={styles.heading}>{card.heading}</h2>
        {card.nothing === null ? (
          <>
            <div className={styles.row}>
              <span className={styles.label}>Cash</span>
              <span className={`${styles.value} ${flashCash}`}>{card.cash}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>Card</span>
              <span className={`${styles.value} ${flashCard}`}>{card.card}</span>
            </div>
            {card.bank.map((line) => (
              <div className={styles.row} key={line.label}>
                <span className={styles.label}>{line.label}</span>
                <span className={styles.value}>{line.value}</span>
              </div>
            ))}
            <div className={`${styles.row} ${styles.total}`}>
              <span className={styles.label}>Usable total</span>
              <span className={`${styles.value} ${card.usable === null ? '' : styles.big} ${flashUsable}`}>
                {card.usable === null ? (
                  'no figure yet'
                ) : card.dagger ? (
                  <DaggerFigure money={card.usable} />
                ) : (
                  card.usable.figure
                )}
              </span>
            </div>
            <Legend id={LEGEND_ID} lines={card.legend} />
          </>
        ) : (
          <p>{card.nothing}</p>
        )}
        <p className={styles.costs}>{card.costs}</p>
      </section>
    </>
  )
}
