// src/ui/screens/money/tray.tsx
// Assets: the money counted, how long it lasts and the costs, in one block.
import type { ReactElement } from 'react'
import { howLongCarriedHeading } from '../../../packages/domain'
import { DaggerFigure, Legend, ProjectedAmount } from '../../parts/projected-amount'
import styles from './tray.module.css'
import type { MoneyPicture, PictureFigure } from './money-picture'

export const TRAY_LEGEND_ID = 'money-assets-legend'

function Row(props: { label: string; children: ReactElement | string }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.label}</span>
      <span className={styles.value}>{props.children}</span>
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

function FigureRow(props: { figure: PictureFigure }): ReactElement {
  return (
    <div className={styles.row}>
      <span className={styles.label}>{props.figure.label}</span>
      <ProjectedAmount money={props.figure.money} />
    </div>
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
      <Row label="Cash">{picture.cash}</Row>
      <Row label="Card">{picture.card}</Row>
      {picture.cardAccess === null ? null : <p>{picture.cardAccess}</p>}
      {picture.withdrawalsNotCounted.length > 0 ? <Lines items={picture.withdrawalsNotCounted} /> : null}
      <div className={styles.row}>
        <span className={styles.label}>Usable total</span>
        {tray.usableDagger ? (
          <DaggerFigure money={picture.usableTotal} />
        ) : (
          <ProjectedAmount money={picture.usableTotal} />
        )}
      </div>
      <Legend id={TRAY_LEGEND_ID} lines={tray.legend} />

      {tray.showHowLong ? (
        <section aria-labelledby="money-howlong" className={styles.block}>
          <h3 id="money-howlong" className={styles.subHeading}>
            {tray.howLongHeading}
          </h3>
          {how.partialNote === null ? null : <p>{how.partialNote}</p>}
          <p className={styles.covers}>{how.covers}</p>
          {how.runsShort === null ? null : <p className={styles.runs}>{how.runsShort}</p>}
          {how.carryClause === null ? null : <p>{how.carryClause}</p>}
          {picture.firstShortAfterPlan === null ? null : <FigureRow figure={picture.firstShortAfterPlan} />}
          {how.pocketAfterPlan === null ? null : (
            <FigureRow
              figure={{
                label: `${how.pocketAfterPlan.label}: ${how.pocketAfterPlan.date}`,
                money: how.pocketAfterPlan.money,
              }}
            />
          )}
        </section>
      ) : null}

      <details className={styles.costs}>
        <summary className={styles.summary}>{tray.costsSummary}</summary>
        {picture.costs.length === 0 ? null : <Lines items={picture.costs} />}
        {how.carried.length > 0 && tray.showHowLong ? (
          <>
            <p className={styles.carried}>{howLongCarriedHeading}</p>
            <Lines items={how.carried.map((cost) => `${cost.label}: ${cost.value}`)} />
          </>
        ) : null}
      </details>
    </section>
  )
}
