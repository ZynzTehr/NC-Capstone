// src/features/spending-plan/update-lists.tsx
// Withdrawals, past due items, and today's due items sections for Update screen.
import type { ReactElement } from 'react'
import { CheckList } from '../../design/primitives/check-list'
import { DayPicker } from '../../design/primitives/day-picker'
import { StatusChoice } from '../../design/primitives/status-choice'
import { reflectedWords, type PlanWindow, type Session } from '../../domain'
import {
  setFutureAnswer,
  setPaidKeys,
  setPastChoice,
  setPastOn,
  setPastWhen,
  setSameDayAnswer,
  type PastChoice,
  type UpdateDraft,
  type updateRows,
} from './update-form'
import { updateWords } from './update-words'
import styles from './update.module.css'

type UpdateRowsResult = ReturnType<typeof updateRows>

function pastChoiceOf(value: string): PastChoice | 'notSure' {
  if (value === 'paid' || value === 'stillOwed' || value === 'drop') return value
  return 'notSure'
}

export function UpdateLists(props: {
  session: Session
  draft: UpdateDraft
  rows: UpdateRowsResult
  plan: PlanWindow
  asOf: string | null
  asOfLabel: string
  errors: ReadonlyMap<string, string>
  onChange: (next: UpdateDraft, names: (key: string) => boolean) => void
}): ReactElement {
  const { session, draft, rows, plan, asOf, asOfLabel, errors, onChange } = props
  const labelOfCost = (costId: string): string => session.costs.find((c) => c.id === costId)?.label ?? costId
  const isMonthly = (costId: string): boolean =>
    session.costs.some((c) => c.id === costId && c.schedule.kind === 'monthly')

  const onPastAnswer = (key: string, value: string): void =>
    onChange(
      setPastChoice(draft, key, pastChoiceOf(value)),
      (name) => name === `p:${key}:answer` || name === `p:${key}:when` || name === `p:${key}:on`,
    )

  return (
    <>
      {rows.sameDay.length > 0 || rows.future.length > 0 ? (
        <section aria-labelledby="update-withdrawals" className={styles.section}>
          <h2 id="update-withdrawals" className={styles.sectionHeading}>
            {updateWords.withdrawalsHeading}
          </h2>
          {rows.sameDay.map((row) => {
            const answer = draft.sameDay.find((entry) => entry.id === row.id)
            const id = `w:${row.id}:reflected`
            return (
              <StatusChoice
                key={id}
                id={id}
                legend={row.legend}
                options={[
                  { value: 'yes', label: reflectedWords.yes },
                  { value: 'no', label: reflectedWords.no },
                ]}
                value={answer === undefined ? null : answer.reflected ? 'yes' : 'no'}
                onChange={(value) => onChange(setSameDayAnswer(draft, row.id, value === 'yes'), (key) => key === id)}
                error={errors.get(id)}
              />
            )
          })}
          {rows.future.map((row) => {
            const answer = draft.future.find((entry) => entry.id === row.id)
            const id = `w:${row.id}:keep`
            return (
              <StatusChoice
                key={id}
                id={id}
                legend={row.legend}
                hint={row.hint}
                options={[
                  { value: 'keep', label: updateWords.futureKeep },
                  { value: 'remove', label: updateWords.futureRemove },
                ]}
                value={answer === undefined ? null : answer.keep ? 'keep' : 'remove'}
                onChange={(value) => onChange(setFutureAnswer(draft, row.id, value === 'keep'), (key) => key === id)}
                error={errors.get(id)}
              />
            )
          })}
        </section>
      ) : null}

      {rows.past.length > 0 ? (
        <section aria-labelledby="update-past" className={styles.section}>
          <h2 id="update-past" className={styles.sectionHeading}>
            {updateWords.pastHeading}
          </h2>
          <p>{updateWords.pastIntro}</p>
          {rows.past.map((row) => {
            const entry = draft.past.find((held) => held.key === row.key)
            const label = labelOfCost(row.costId)
            const options = [
              { value: 'paid', label: updateWords.pastPaid },
              { value: 'stillOwed', label: updateWords.pastStillOwed },
              ...(row.dropAllowed ? [{ value: 'drop', label: updateWords.pastDrop }] : []),
              { value: 'notSure', label: updateWords.pastNotSure },
            ]
            return (
              <div key={row.key} className={styles.answer}>
                <StatusChoice
                  id={`p:${row.key}:answer`}
                  legend={row.legend}
                  hint={row.dropAllowed || isMonthly(row.costId) ? undefined : updateWords.pastLockedHint}
                  options={options}
                  value={entry === undefined ? 'notSure' : entry.choice}
                  onChange={(value) => onPastAnswer(row.key, value)}
                  error={errors.get(`p:${row.key}:answer`)}
                />
                {entry !== undefined && entry.choice === 'stillOwed' ? (
                  <>
                    <StatusChoice
                      id={`p:${row.key}:when`}
                      legend={updateWords.whenLegend(label)}
                      options={[
                        { value: 'countDay', label: updateWords.whenCountDay(asOfLabel) },
                        { value: 'otherDay', label: updateWords.whenOtherDay },
                      ]}
                      value={entry.counts}
                      onChange={(value) =>
                        onChange(
                          setPastWhen(draft, row.key, value === 'otherDay' ? 'otherDay' : 'countDay'),
                          (key) => key === `p:${row.key}:when` || key === `p:${row.key}:on`,
                        )
                      }
                      error={errors.get(`p:${row.key}:when`)}
                    />
                    {entry.counts === 'otherDay' ? (
                      <DayPicker
                        id={`p:${row.key}:on`}
                        label={updateWords.onDayLabel(label)}
                        plan={plan}
                        from={asOf ?? undefined}
                        value={entry.on}
                        onChange={(value) =>
                          onChange(setPastOn(draft, row.key, value), (key) => key === `p:${row.key}:on`)
                        }
                        otherDate={{ optionLabel: updateWords.onAfterEnd, fieldLabel: updateWords.onDateLabel(label) }}
                        error={errors.get(`p:${row.key}:on`)}
                      />
                    ) : null}
                  </>
                ) : null}
              </div>
            )
          })}
        </section>
      ) : null}

      {rows.today.length > 0 ? (
        <section aria-labelledby="update-today" className={styles.section}>
          <h2 id="update-today" className={styles.sectionHeading}>
            {updateWords.todayHeading}
          </h2>
          <CheckList
            id="paid"
            legend={updateWords.paidLegend}
            hint={updateWords.paidHint(asOfLabel)}
            options={rows.today.map((row) => ({ value: row.key, label: row.label }))}
            values={draft.paid}
            onChange={(values) => onChange(setPaidKeys(draft, values), (key) => key === 'paid')}
            error={errors.get('paid')}
          />
        </section>
      ) : null}
    </>
  )
}
