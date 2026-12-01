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
      {props.money.figure}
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
