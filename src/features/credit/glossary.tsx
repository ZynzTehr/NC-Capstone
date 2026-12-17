// src/features/credit/glossary.tsx
// Step 4 of "See my credit report" (ticket 57, G1 to G13): the six words a report uses, as a description list.
// Stage F of ticket 58 places the six credit-word targets and "?" marks when creditReader(today) is ready (decision 21).
import type { ReactElement } from 'react'
import type { CreditReaderView } from '../../content/index'
import { CREDIT_WORD_IDS } from '../../design/primitives/credit-word-ids'
import { HelpMark } from '../../design/primitives/help-mark'
import { helpAttr } from '../../design/primitives/targets'
import styles from './credit-route.module.css'
import { ReaderFallback } from './reader'

export function Glossary(props: { view: CreditReaderView }): ReactElement {
  const { view } = props
  if (!('words' in view)) return <ReaderFallback view={view} />
  return (
    <>
      <dl className={styles.words}>
        {view.words.map((entry) => {
          const meta = Object.hasOwn(CREDIT_WORD_IDS, entry.word) ? CREDIT_WORD_IDS[entry.word] : undefined
          return (
            <div key={entry.word} className={styles.word} {...(meta === undefined ? {} : helpAttr(meta.targetId))}>
              <dt>{entry.word}</dt>
              {meta === undefined ? null : (
                <dd className={`${styles.wordMark} screen-only`}>
                  <HelpMark entryId={meta.entryId} term={entry.word} />
                </dd>
              )}
              <dd className={styles.wordMeaning}>{entry.meaning}</dd>
            </div>
          )
        })}
      </dl>
      <p className={styles.muted}>{view.wordsNote}</p>
    </>
  )
}
