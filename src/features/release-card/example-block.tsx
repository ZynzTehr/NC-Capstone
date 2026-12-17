// src/features/release-card/example-block.tsx
import type { ReactElement } from 'react'
import { exampleHeadingPrefix, exampleQuestionsHeading, type ExampleView } from '../../content/index'
import { ExternalLink } from '../../design/primitives/external-link'
import styles from './card-lessons.module.css'

export function ExampleBlock(props: { example: ExampleView }): ReactElement {
  const { example } = props
  return (
    <section className={styles.example}>
      <h3>{`${exampleHeadingPrefix}${example.head.title}`}</h3>
      {example.head.rows.map((entry) => (
        <p key={entry.label}>
          <strong>{entry.label}</strong>
          {`: ${entry.value}`}
        </p>
      ))}
      {'provisions' in example ? (
        <>
          {example.provisions.map((provision) => (
            <div key={provision.heading}>
              <h4>{provision.heading}</h4>
              {provision.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          ))}
          <h4>{exampleQuestionsHeading}</h4>
          <ul className={styles.list}>
            {example.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <ExternalLink link={example.source} variant="plain" />
        </>
      ) : 'notice' in example ? (
        <>
          <p className={styles.warning}>{example.notice}</p>
          <h4>{exampleQuestionsHeading}</h4>
          <ul className={styles.list}>
            {example.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
          <ExternalLink link={example.source} variant="plain" />
        </>
      ) : (
        <>
          <p className={styles.warning}>{example.warning}</p>
          <ExternalLink link={example.source} variant="plain" />
        </>
      )}
    </section>
  )
}
