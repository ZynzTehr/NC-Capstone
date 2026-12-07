// src/ui/screens/credit/reader.tsx
// Step 3 of "See my credit report" (ticket 57, D1 to D30): the parts of a credit report on Dana's fictional sample, drawn
// plainly: each part is a section with its lines in a list. The tag over the sample is text, and every outside address
// comes from the reader record's links.
import { useId, type ReactElement } from 'react'
import { creditReaderWords, type CreditReaderView } from '../../../packages/content/index'
import { Tag } from '../../parts/eyebrow'
import { SourceIndex } from '../../parts/source-index'
import styles from './credit.module.css'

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
      <p className={styles.sampleTag}>
        <Tag fictional>{sample.tag}</Tag>
      </p>
      <h2 id={headingId} className={styles.sampleHeading}>
        {sample.heading}
      </h2>
      <p className={styles.muted}>{sample.note}</p>
      {sample.parts.map((part) => (
        <section key={part.id} className={styles.part} aria-labelledby={`${headingId}-${part.id}`}>
          <h3 id={`${headingId}-${part.id}`} className={styles.partHeading}>
            {part.name}
          </h3>
          <p>{part.whatItIs}</p>
          <ul className={styles.sampleLines}>
            {part.lines.map((line, index) => (
              <li key={line}>
                {line}
                {part.mark !== undefined && part.mark.line === index ? (
                  <span className={styles.mark} aria-hidden="true">
                    {part.mark.mark}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
          {part.mark === undefined ? null : <p className={styles.muted}>{part.mark.note}</p>}
          <p className={styles.lookLabel}>{creditReaderWords.lookFor}</p>
          <ul className={styles.points}>
            {part.lookFor.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {part.note === undefined ? null : <p>{part.note}</p>}
        </section>
      ))}
      <p className={styles.fictionalLine}>{sample.fictionalLine}</p>
      <p>{sample.close}</p>
      <p className={styles.caution}>{sample.caution}</p>
    </section>
  )
}
