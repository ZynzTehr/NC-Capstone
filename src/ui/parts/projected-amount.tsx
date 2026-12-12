// src/ui/parts/projected-amount.tsx
// The one component that prints a MoneyText. The figure and its lines sit in one element, so a figure is
// never placed without the lines that say what it leaves out.
import type { ReactElement } from 'react'
import type { MoneyText } from '../../packages/domain'
import styles from './projected-amount.module.css'

export function ProjectedAmount(props: { money: MoneyText }): ReactElement {
  const { figure, lines } = props.money
  return (
    <span className={styles.amount} data-projected="">
      <strong className={styles.figure}>{figure}</strong>
      {lines.map((line, index) => (
        <span key={`${index}-${line}`} className={styles.line}>
          {line}
        </span>
      ))}
    </span>
  )
}

/** A figure that reads inside a sentence. Print its lines after the sentence with `ProjectedLines`. */
export function ProjectedFigure(props: { money: MoneyText }): ReactElement {
  return (
    <strong className={styles.inlineFigure} data-projected-inline="">
      <span className={styles.whole}>{props.money.figure}</span>
    </strong>
  )
}

/** The lines of the figures used in a sentence, each once, one under another. */
export function ProjectedLines(props: { moneys: MoneyText[] }): ReactElement | null {
  const lines = [...new Set(props.moneys.flatMap((money) => money.lines))]
  if (lines.length === 0) return null
  return (
    <span className={styles.inlineLines}>
      {lines.map((line) => (
        <span key={line} className={styles.line}>
          {line}
        </span>
      ))}
    </span>
  )
}

/** The figure of a MoneyText with a dagger when it leaves something out, and no lines. The lines are written once in a
 *  `Legend` beside the figures. Use it where space is tight: a calendar cell, the day panel, the assets block. */
export function DaggerFigure(props: { money: MoneyText; className?: string }): ReactElement {
  const { figure, lines } = props.money
  const short = figure.endsWith(' short')
  const amount = short ? figure.slice(0, -' short'.length) : figure
  return (
    <strong className={props.className ?? styles.inlineFigure} data-projected-dagger="">
      <span className={styles.whole}>{amount}</span>
      {short ? ' short' : null}
      {lines.length > 0 ? (
        <>
          <wbr />
          <span>†</span>
        </>
      ) : null}
    </strong>
  )
}

/** The legend of the dagger: one line for each distinct text, the dagger first. `lines` already carry it. */
export function Legend(props: { id: string; lines: string[]; className?: string }): ReactElement | null {
  if (props.lines.length === 0) return null
  return (
    <p id={props.id} className={props.className ?? styles.legend} data-legend="">
      {props.lines.map((line) => (
        <span key={line} className={styles.line}>
          {line}
        </span>
      ))}
    </p>
  )
}
