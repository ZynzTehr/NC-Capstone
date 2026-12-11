// src/ui/screens/money/tray.tsx
// Assets: the money counted and the costs, in one block. From 64em it heads the side column, and How long it lasts or
// the chosen day comes after it.
import type { ReactElement } from 'react'
import { howLongCarriedHeadingOfText } from '../../../packages/domain'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import { HelpMark } from '../../wren/help-mark'
import { helpAttr } from '../../wren/targets'
import styles from './tray.module.css'
import type { MoneyPicture } from './money-picture'

export const TRAY_LEGEND_ID = 'money-assets-legend'

/** A label and its value. A dollar figure is serif; words in its place ("No card", "not entered", "I don't know") are
 *  the mockup's smaller sans type. */
function Row(props: { label: string; children: ReactElement | string }): ReactElement {
  const words = typeof props.children === 'string' && !props.children.startsWith('$')
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.label}</span>
      <span className={words ? styles.words : styles.value}>{props.children}</span>
    </div>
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

export function Tray(props: { picture: MoneyPicture }): ReactElement {
  const { picture } = props
  const { tray, howLong: how } = picture
  return (
    <section aria-labelledby="money-assets" className={styles.tray}>
      <h2 id="money-assets" className={styles.heading}>
        {tray.heading}
      </h2>
      <p className={styles.counted}>{picture.countedLabel}</p>
      <p className={styles.plan}>{picture.planLine}</p>
      <Row label="Cash">{picture.cash}</Row>
      <Row label="Card">{picture.card}</Row>
      {picture.cardAccess === null ? null : <p>{picture.cardAccess}</p>}
      {picture.bank.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {picture.withdrawalsNotCounted.length > 0 ? <Lines items={picture.withdrawalsNotCounted} /> : null}
      <div className={`${styles.row} ${styles.total}`} {...helpAttr('picture-usable')}>
        <span className={styles.label}>Usable total</span>
        <HelpMark entryId="W29" term="usable" />
        {tray.usableDagger ? (
          <DaggerFigure money={picture.usableTotal} />
        ) : (
          <ProjectedAmount money={picture.usableTotal} />
        )}
      </div>
      <Legend id={TRAY_LEGEND_ID} lines={tray.legend} />

      {picture.costRows.length === 0 ? null : (
        <details className={`${styles.costs} screen-only`}>
          <summary className={styles.summary}>
            <span>
              Total costs <span className={styles.count}>({picture.costRows.length})</span>
            </span>
          </summary>
          <ul className={styles.costList}>
            {picture.costRows.map((cost, index) => (
              <li key={`${index}-${cost.name}`} className={styles.costRow}>
                {/* The short line is for the eye. The whole sentence is what a screen reader reads. */}
                <span aria-hidden="true">{cost.name}</span>
                <span aria-hidden="true" className={styles.costAmount}>
                  {cost.short}
                </span>
                <span className={styles.sr}>{cost.full}</span>
              </li>
            ))}
          </ul>
          {how.carried.length > 0 && tray.showHowLong ? (
            <>
              <p className={styles.carried}>{howLongCarriedHeadingOfText(how)}</p>
              <Lines items={how.carried.map((cost) => `${cost.label}: ${cost.value}`)} />
            </>
          ) : null}
        </details>
      )}
    </section>
  )
}
