// src/ui/screens/credit/glossary.tsx
// Step 4 of "See my credit report" (ticket 57, G1 to G13): the six words a report uses, as a description list.
import type { ReactElement } from 'react'
import type { CreditReaderView } from '../../../packages/content/index'
import styles from './credit.module.css'
import { ReaderFallback } from './reader'

export function Glossary(props: { view: CreditReaderView }): ReactElement {
  const { view } = props
  if (!('words' in view)) return <ReaderFallback view={view} />
  return (
    <>
      <dl className={styles.words}>
        {view.words.map((entry) => (
          <div key={entry.word} className={styles.word}>
            <dt>{entry.word}</dt>
            <dd>{entry.meaning}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.muted}>{view.wordsNote}</p>
    </>
  )
}
