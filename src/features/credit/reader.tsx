// src/features/credit/reader.tsx
// Step 3 of "See my credit report" (ticket 57, D1 to D30): the parts of a credit report on Dana's fictional sample, drawn as
// a small report card (stage 3): a letterhead strip with the tag, and the five parts as stacked panels, each with its sample
// lines in a ruled box and "what it is" and "Look for" beside it. Dana's mark is a pencil mark on the line. Every part is in the
// page in reading order, so the screen order and the Tab order are the same. The tag over the sample is text, and every
// outside address comes from the reader record's links.
import { useId, type ReactElement } from 'react'
import { creditReaderWords, type CreditReaderView } from '../../content/index'
import { Tag } from '../../design/primitives/eyebrow'
import { SourceIndex } from '../../design/primitives/source-index'
import styles from './credit-route.module.css'

/** The warning or the notice that stands in place of the sample and the words, with the reader's official sources. */
export function ReaderFallback(props: { view: Exclude<CreditReaderView, { view: 'ready' }> }): ReactElement {
  const { view } = props
  return (
    <>
      <p className={styles.warning}>{'warning' in view ? view.warning : view.notice}</p>
      <SourceIndex links={view.sourceIndex} />
    </>
  )
}

/** Step 3: the sample when the reader is ready, the warning or the notice and the sources when it is not. The fallback is chosen
 *  before any hook, so a test can call this function and read what it returns. */
export function Reader(props: { view: CreditReaderView }): ReactElement {
  const { view } = props
  if (!('sample' in view)) return <ReaderFallback view={view} />
  return <Sample sample={view.sample} />
}

function Sample(props: { sample: Extract<CreditReaderView, { view: 'ready' }>['sample'] }): ReactElement {
  const { sample } = props
  const headingId = useId()
  return (
    <section className={styles.sample} aria-labelledby={headingId}>
      <header className={styles.letterhead}>
        <div className={styles.letterheadText}>
          <h2 id={headingId} className={styles.sampleHeading}>
            {sample.heading}
          </h2>
          <p className={styles.letterheadNote}>{sample.note}</p>
        </div>
        <p className={styles.sampleTag}>
          <Tag fictional>{sample.tag}</Tag>
        </p>
      </header>
      <div className={styles.parts}>
        {sample.parts.map((part) => (
          <section key={part.id} className={styles.part} aria-labelledby={`${headingId}-${part.id}`}>
            <h3 id={`${headingId}-${part.id}`} className={styles.partHeading}>
              {part.name}
            </h3>
            <div className={styles.panel}>
              <div className={styles.ledgerColumn}>
                <ul className={styles.ledger}>
                  {part.lines.map((line, index) => (
                    <li
                      key={line}
                      className={part.mark !== undefined && part.mark.line === index ? styles.marked : undefined}
                    >
                      {line}
                      {part.mark !== undefined && part.mark.line === index ? (
                        <span className={styles.mark} aria-hidden="true">
                          {part.mark.mark}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
                {part.mark === undefined ? null : <p className={styles.markNote}>{part.mark.note}</p>}
              </div>
              <div className={styles.why}>
                <p className={styles.whatItIs}>{part.whatItIs}</p>
                <p className={styles.lookLabel}>{creditReaderWords.lookFor}</p>
                <ul className={styles.points}>
                  {part.lookFor.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            </div>
            {part.note === undefined ? null : <p className={styles.partNote}>{part.note}</p>}
          </section>
        ))}
      </div>
      <div className={styles.cardFoot}>
        <p className={styles.fictionalLine}>{sample.fictionalLine}</p>
        <p>{sample.close}</p>
        <p className={styles.caution}>{sample.caution}</p>
      </div>
    </section>
  )
}
