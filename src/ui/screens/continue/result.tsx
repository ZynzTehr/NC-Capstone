// src/ui/screens/continue/result.tsx
// What the rebuilt session shows: three figures, the fixed prompt to compare them with the sheet's Check line, and the
// costs from before the day I counted, each with its question.
import type { ReactElement } from 'react'
import { dayLabel, formatAmount, type PastOccurrence, type PlanWindow, type Session } from '../../../packages/domain'
import { weekSheetFigures } from '../../../packages/sheets/index'
import { DayPicker } from '../../parts/day-picker'
import { ProjectedAmount } from '../../parts/projected-amount'
import { StatusChoice } from '../../parts/status-choice'
import styles from '../../parts/surface.module.css'
import resultStyles from './continue.module.css'
import { continueWords } from './continue-words'
import { answerError, answerKey, repeatedNames, type AnswerKey, type PastAnswerDraft } from './continue-form'

export const RESULT_ID = 'continue-result'

function Row(props: { label: string; children: ReactElement | string }): ReactElement {
  return (
    <div className={resultStyles.row}>
      <dt className={resultStyles.rowLabel}>{props.label}</dt>
      <dd className={resultStyles.rowValue}>{props.children}</dd>
    </div>
  )
}

export function ResultView(props: {
  session: Session
  /** The session as first rebuilt, before any answer. A dropped cost keeps its legend from it. */
  rebuilt: Session
  plan: PlanWindow
  countedOn: string
  questions: readonly PastOccurrence[]
  answers: ReadonlyMap<AnswerKey, PastAnswerDraft>
  /** The note for a question whose cost could carry a request, keyed by cost id. */
  requestNotes: ReadonlyMap<string, string>
  onAnswer: (key: AnswerKey, answer: PastAnswerDraft) => void
  /** The heading and the prompt: the sheet's own, or a code's. */
  heading?: string
  prompt?: string
  /** A note read straight after the heading, so the one who lands on the heading hears it before the figures. */
  note?: string
}): ReactElement | null {
  const { session, rebuilt, plan, countedOn, questions, answers, requestNotes, onAnswer } = props
  const figures = weekSheetFigures(session)
  if (figures === null) return null
  const repeated = repeatedNames(session)
  return (
    <>
      <h2 id={RESULT_ID} tabIndex={-1} className={styles.sectionHeading}>
        {props.heading ?? continueWords.resultHeading}
      </h2>
      {props.note === undefined ? null : <p className={resultStyles.fictional}>{props.note}</p>}
      <dl className={resultStyles.rows}>
        <Row label="Usable total">
          <ProjectedAmount money={figures.usableTotal} />
        </Row>
        <Row label={figures.endLabel}>
          <ProjectedAmount money={figures.end} />
        </Row>
        <Row label="First short day">{figures.firstShort}</Row>
      </dl>
      {figures.payNote === null ? null : <p>{figures.payNote}</p>}
      <p>{props.prompt ?? continueWords.prompt}</p>
      {repeated.length === 0 ? null : <p>{continueWords.repeated(repeated)}</p>}
      {questions.length === 0 ? null : (
        <>
          <h2 className={styles.sectionHeading}>{continueWords.questionsHeading}</h2>
          <p>{continueWords.questionsIntro}</p>
          {questions.map((question) => {
            const key = answerKey(question)
            const id = `q:${question.costId}:${question.date}`
            const cost = rebuilt.costs.find((c) => c.id === question.costId)
            const amount = question.amount.kind === 'known' ? formatAmount(question.amount) : 'amount not known'
            const answer = answers.get(key) ?? null
            const error = answer === null ? undefined : (answerError(answer, countedOn) ?? undefined)
            const options = [
              { value: 'paid', label: continueWords.answerPaid },
              { value: 'stillOwed', label: continueWords.answerOwed },
              ...(question.dropAllowed ? [{ value: 'drop', label: continueWords.answerDrop }] : []),
            ]
            return (
              <div key={key}>
                <StatusChoice
                  id={id}
                  legend={continueWords.questionLegend(cost?.label ?? '', amount, dayLabel(plan, question.date))}
                  hint={requestNotes.get(question.costId)}
                  options={options}
                  value={answer === null ? null : answer.kind}
                  onChange={(value) => {
                    if (value === 'paid') onAnswer(key, { kind: 'paid' })
                    else if (value === 'drop') onAnswer(key, { kind: 'drop' })
                    else if (value === 'stillOwed') onAnswer(key, { kind: 'stillOwed', on: { kind: 'none' } })
                  }}
                />
                {answer !== null && answer.kind === 'stillOwed' ? (
                  <DayPicker
                    id={`${id}:on`}
                    label={continueWords.owedOn}
                    hint={continueWords.countsHint}
                    plan={plan}
                    from={countedOn}
                    value={answer.on}
                    onChange={(on) => onAnswer(key, { kind: 'stillOwed', on })}
                    otherDate={{
                      optionLabel: continueWords.owedOtherOption,
                      fieldLabel: continueWords.owedOtherField,
                    }}
                    error={error}
                  />
                ) : null}
              </div>
            )
          })}
        </>
      )}
    </>
  )
}
