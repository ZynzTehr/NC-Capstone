// src/ui/screens/card-guide/card-guide.tsx
import { useState, type ReactElement } from 'react'
import {
  agreementsLine,
  asksHeading,
  bankTitle,
  cardGuide,
  cardGuideTitle,
  examplesHeading,
  examplesIntro,
  pendingHeading,
  printQuestions,
  questionHint,
  questionLabel,
  questionMaxLength,
  questionMaxLines,
  termsHeading,
} from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { ExternalLink } from '../../parts/external-link'
import { SourceIndex } from '../../parts/source-index'
import { TextArea } from '../../parts/text-area'
import { useGuideQuestion } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { ExampleBlock } from './example-block'
import { rememberQuestion, startingQuestion } from './guide-question'
import styles from './card-guide.module.css'

export function CardGuide(): ReactElement {
  const navigate = useNavigate()
  const holder = useGuideQuestion()
  const guide = cardGuide(todayLocal())
  const defaultQuestion = guide !== null && 'defaultQuestion' in guide ? guide.defaultQuestion : ''
  const [question, setQuestion] = useState(() => startingQuestion(holder.read(), defaultQuestion))

  if (guide === null) {
    return (
      <>
        <ScreenHeading>{cardGuideTitle}</ScreenHeading>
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
        <ScreenHeading>{cardGuideTitle}</ScreenHeading>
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

  const directory = guide.balanceSources[0]
  return (
    <>
      <ScreenHeading>{cardGuideTitle}</ScreenHeading>
      <p>{guide.head.checkedLine}</p>
      {guide.warning === null ? null : <p className={styles.warning}>{guide.warning}</p>}
      {guide.intro.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <h2>{termsHeading}</h2>
      <TextArea
        id="guide-question"
        label={questionLabel}
        hint={questionHint}
        value={question}
        maxLength={questionMaxLength}
        maxLines={questionMaxLines}
        onChange={(next) => {
          setQuestion(next)
          rememberQuestion(holder, next, guide.defaultQuestion)
        }}
      />
      <h3>{asksHeading}</h3>
      <ul className={styles.list}>
        {guide.asks.map((ask) => (
          <li key={ask}>{ask}</li>
        ))}
      </ul>
      {guide.askNotes.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <p>{agreementsLine}</p>
      {directory === undefined ? null : <ExternalLink link={directory} variant="plain" />}
      <h2>{examplesHeading}</h2>
      {examplesIntro.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {guide.examples.map((example) => (
        <ExampleBlock key={example.head.id} example={example} />
      ))}
      <h2>{pendingHeading}</h2>
      {guide.pending.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <div className={styles.actions}>
        <button
          type="button"
          className={controls.primary}
          onClick={() => navigate('sheet', { sheet: { kind: 'cardGuide', ref: 'balance' } })}
        >
          {printQuestions}
        </button>
        <button type="button" className={controls.plain} onClick={() => navigate('bank')}>
          {bankTitle}
        </button>
      </div>
      <SourceIndex links={guide.balanceSources} />
      <div className={styles.actions}>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          Back to start
        </button>
      </div>
    </>
  )
}
