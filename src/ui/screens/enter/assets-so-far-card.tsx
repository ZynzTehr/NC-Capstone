// src/ui/screens/enter/assets-so-far.tsx
// "Assets so far": a card on a wide screen and a one-line strip that opens on a phone. It reads the draft and the
// session, so it can never state a figure the picture will not show.
import { useState, useSyncExternalStore, type ReactElement } from 'react'
import { helpAttr } from '../../wren/targets'
import { useFlash } from '../../parts/flash'
import { DaggerFigure, Legend } from '../../parts/projected-amount'
import type { AssetsSoFar } from './assets-so-far'
import styles from './assets-card.module.css'

const CARD_ID = 'enter-assets-card'
export const LEGEND_ID = 'enter-assets-legend'

/** The width at which the card gives way to the one-line strip, as the stylesheet draws it. */
const PHONE = '(max-width: 40rem)'

function watchPhone(onChange: () => void): () => void {
  const list = matchMedia(PHONE)
  list.addEventListener('change', onChange)
  return () => list.removeEventListener('change', onChange)
}

/** True while the strip is the drawing the person sees. Wren points at that drawing, and at the card otherwise, so the id is
 *  on one element only (ticket 58). */
function usePhone(): boolean {
  return useSyncExternalStore(
    watchPhone,
    () => matchMedia(PHONE).matches,
    () => false,
  )
}

/** A box that holds words, such as `not entered`, is drawn in the small sans of the mockup, and one that holds an amount in the
 *  serif figure. */
const wordsOnly = (text: string): string => (/^[−-]?\$/.test(text) ? '' : (styles.small ?? ''))

export function AssetsSoFarView(props: { card: AssetsSoFar }): ReactElement {
  const { card } = props
  const [open, setOpen] = useState(false)
  const phone = usePhone()
  // A figure that changes in place flashes once, as in the redesign mockup (ticket 55), only when motion is allowed.
  const flashCash = useFlash(card.cash)
  const flashCard = useFlash(card.card)
  const flashUsable = useFlash(card.usable === null ? '' : `${card.usable.figure}${card.dagger ? '†' : ''}`)
  return (
    <>
      <div className={styles.strip} {...(phone ? helpAttr('enter-assets') : {})}>
        <button
          type="button"
          className={styles.stripButton}
          aria-expanded={open}
          aria-controls={CARD_ID}
          onClick={() => setOpen(!open)}
        >
          <span className={styles.stripText}>{card.strip}</span>
          <span className={styles.caret} aria-hidden="true">
            {open ? 'Hide' : 'Show'}
          </span>
          <span className={styles.sr}>
            {card.legend.map((line) => `, ${line}`).join('')}
            {open ? ', Hide assets so far' : ', Show assets so far'}
          </span>
        </button>
      </div>
      <section
        id={CARD_ID}
        aria-label={card.heading}
        className={`${styles.card} ${open ? styles.open : ''}`}
        {...(phone ? {} : helpAttr('enter-assets'))}
      >
        <h2 className={styles.heading}>{card.heading}</h2>
        {card.counted === null ? null : <p className={styles.counted}>{card.counted}</p>}
        {card.nothing === null ? null : <p className={styles.nothing}>{card.nothing}</p>}
        <div className={styles.row}>
          <span className={styles.label}>Cash</span>
          <span className={`${styles.value} ${wordsOnly(card.cash)} ${flashCash}`}>{card.cash}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Card</span>
          <span className={`${styles.value} ${wordsOnly(card.card)} ${flashCard}`}>
            {card.card}
            {card.cardAccess === null ? null : <small className={styles.access}>{card.cardAccess}</small>}
          </span>
        </div>
        {card.bank.map((line) => (
          <div className={styles.row} key={line.label}>
            <span className={styles.label}>{line.label}</span>
            <span className={`${styles.value} ${styles.small}`}>{line.value}</span>
          </div>
        ))}
        <div className={`${styles.row} ${styles.total}`}>
          <span className={styles.label}>Usable total</span>
          <span className={`${styles.value} ${card.usable === null ? styles.small : styles.big} ${flashUsable}`}>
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
        {card.calendar === null ? null : (
          <div className={styles.smallCalendar} aria-hidden="true">
            <p className={styles.smallCaption}>{card.calendar.caption}</p>
            <div className={styles.smallGrid}>
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((initial, index) => (
                <span key={`${initial}${index}`} className={styles.smallHead}>
                  {initial}
                </span>
              ))}
              {card.calendar.weeks.flat().map((cell) => (
                <span
                  key={cell.date}
                  className={[
                    styles.smallDay,
                    cell.inPlan ? styles.smallIn : '',
                    cell.day1 ? styles.smallDay1 : '',
                    cell.planEnd ? styles.smallEnd : '',
                    cell.oneOff ? styles.smallDot : '',
                  ].join(' ')}
                >
                  {cell.text}
                </span>
              ))}
            </div>
            <p className={styles.smallKey}>{card.calendar.key}</p>
          </div>
        )}
        <p className={styles.costs}>{card.costs}</p>
      </section>
    </>
  )
}
