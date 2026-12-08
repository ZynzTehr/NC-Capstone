// src/ui/screens/money/code-card.tsx
// The resume code card on the money picture: the numbers of the return values as words, six to a line, so a person can
// continue on another day (ticket 60, stage B). It is computed from the session on every render and kept nowhere. The words are
// plain text in one block that selects whole with one tap or click, so the device's own copy does the rest: the page never
// touches the clipboard.
import type { ReactElement } from 'react'
import { RESUME_CANNOT, resumeCountText } from '../../../packages/sheets/index'
import controls from '../../parts/controls.module.css'
import { QrSquare } from '../../parts/qr-square'
import { useNavigate } from '../../shell/shell'
import surface from '../../parts/surface.module.css'
import { codeCardWords } from './code-card-words'
import styles from './code-card.module.css'
import type { CodeCard } from './code-card-model'

const HEADING_ID = 'money-code'

/** The block is keyed by its words, so a changed code is a new block and its lines settle in again. */
function Words(props: { lines: string[][] }): ReactElement {
  return (
    <ol
      key={props.lines.flat().join(' ')}
      className={styles.words}
      aria-label={codeCardWords.blockName}
      data-code-words=""
    >
      {props.lines.map((line, at) => (
        <li key={at} className={styles.line}>
          <span className={styles.lineLabel}>{codeCardWords.line(at + 1)}</span>
          {line.map((word, place) => (
            <span key={place} className={styles.word}>
              {word}{' '}
            </span>
          ))}
        </li>
      ))}
    </ol>
  )
}

export function CodeCardView(props: { card: CodeCard }): ReactElement {
  const { card } = props
  const navigate = useNavigate()
  return (
    <div className={`${styles.wrap} screen-only`} data-code-card="">
      <section aria-labelledby={HEADING_ID} className={`${surface.raised} ${styles.card}`}>
        <div className={styles.head}>
          <h2 id={HEADING_ID} className={styles.heading}>
            {codeCardWords.heading}
          </h2>
          {card.kind === 'cannot' ? null : <p className={styles.intro}>{codeCardWords.intro}</p>}
        </div>
        <div className={styles.body}>
          {card.fictional ? <p className={styles.note}>{codeCardWords.fictional}</p> : null}
          {card.kind === 'cannot' ? (
            <p>{RESUME_CANNOT}</p>
          ) : (
            <>
              <p className={styles.count}>{resumeCountText(card.words, card.lines.length)}</p>
              <Words lines={card.lines} />
              <p className={styles.select}>{codeCardWords.select}</p>
              <QrSquare text={card.square} caption={codeCardWords.square} className={styles.square} />
            </>
          )}
          <button type="button" className={controls.choice} onClick={() => navigate('week-sheet')}>
            {codeCardWords.toSheet}
          </button>
        </div>
        {card.kind === 'cannot' ? null : (
          <div className={styles.foot}>
            <p className={styles.warning}>{codeCardWords.warning}</p>
            <p>{codeCardWords.change}</p>
          </div>
        )}
      </section>
    </div>
  )
}
