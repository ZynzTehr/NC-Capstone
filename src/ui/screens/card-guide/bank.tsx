// src/ui/screens/card-guide/bank.tsx
import type { ReactElement } from 'react'
import { bankHeading, bankTitle, cardGuide, cardGuideTitle, printQuestions } from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { ExternalLink } from '../../parts/external-link'
import { SourceIndex } from '../../parts/source-index'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import styles from './card-guide.module.css'

export function Bank(): ReactElement {
  const navigate = useNavigate()
  const guide = cardGuide(todayLocal())

  if (guide === null) {
    return (
      <>
        <ScreenHeading>{bankTitle}</ScreenHeading>
        <div className={styles.actions}>
          <button type="button" className={controls.plain} onClick={() => navigate('start')}>
            Back to start
          </button>
        </div>
      </>
    )
  }

  if (!('defaultQuestion' in guide)) {
    return (
      <>
        <ScreenHeading>{bankTitle}</ScreenHeading>
        <p>{guide.head.checkedLine}</p>
        <p className={styles.warning}>{guide.notice}</p>
        <SourceIndex links={guide.sourceIndex} />
        <div className={styles.actions}>
          <button type="button" className={controls.plain} onClick={() => navigate('start')}>
            Back to start
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <ScreenHeading>{bankTitle}</ScreenHeading>
      <p>{guide.head.checkedLine}</p>
      {guide.warning === null ? null : <p className={styles.warning}>{guide.warning}</p>}
      {guide.bank.intro.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <h2>{bankHeading}</h2>
      <ul className={styles.list}>
        {guide.bank.topics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
      {guide.bank.notes.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {guide.bank.links.map((link) => (
        <ExternalLink key={link.id} link={link} variant="plain" />
      ))}
      <div className={styles.actions}>
        <button
          type="button"
          className={controls.primary}
          onClick={() => navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'bank' } })}
        >
          {printQuestions}
        </button>
        <button type="button" className={controls.plain} onClick={() => navigate('card-guide')}>
          {cardGuideTitle}
        </button>
      </div>
      <SourceIndex links={guide.bank.links} />
      <div className={styles.actions}>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          Back to start
        </button>
      </div>
    </>
  )
}
