// src/features/spending-plan/enter-folds.tsx
// Collapsible Plan Dates fold and Optional Time + Card Withdrawals fold on the Enter screen.
import type { ReactElement } from 'react'
import { dayLabel, reflectedWords, type LocalDate, type PlanWindow, type Session } from '../../domain'
import { shortDate } from '../../domain/spending-plan'
import { GuideIcon } from '../../design/layout/guide-icons'
import controls from '../../design/primitives/controls.module.css'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import { distinctNames } from '../../design/primitives/distinct-names'
import type { DayDraft } from '../../design/primitives/field-values'
import { MoneyField } from '../../design/primitives/money-field'
import { stillSaved } from './not-counted'
import { PlanEndField } from '../../design/primitives/plan-end-field'
import { ProjectedFigure, ProjectedLines } from '../../design/primitives/projected-amount'
import { StatusChoice } from '../../design/primitives/status-choice'
import surface from '../../design/primitives/surface.module.css'
import { TextField } from '../../design/primitives/text-field'
import { helpAttr } from '../../design/primitives/targets'
import styles from './enter.module.css'
import {
  asksReflected,
  setDraftEnd,
  setDraftPlan,
  setDraftUnsure,
  type EntryDraft,
  type WithdrawalDraft,
} from './entry-form'
import { transferOf } from './transfer'

export const ADD_WITHDRAWAL_ID = 'add-withdrawal'

export function PlanDatesFold(props: {
  draft: EntryDraft
  session: Session
  plan: PlanWindow | null
  end: LocalDate | null
  datesOpen: boolean
  errors: ReadonlyMap<string, string>
  onToggleOpen: (open: boolean) => void
  onChange: (next: EntryDraft, field?: string | string[]) => void
}): ReactElement {
  const { draft, session, plan, end, datesOpen, errors, onToggleOpen, onChange } = props
  return (
    <details className={styles.fold} open={datesOpen} onToggle={(event) => onToggleOpen(event.currentTarget.open)}>
      <summary className={styles.foldSummary} {...(!datesOpen && !draft.unsure ? helpAttr('enter-plan-end') : {})}>
        <span {...(!datesOpen ? helpAttr('enter-day1') : {})}>
          Plan dates ·{' '}
          {plan !== null && end !== null
            ? `${shortDate(plan.start)} – ${shortDate(end)} (${plan.lengthDays} days)`
            : 'Choose dates'}
        </span>
        <GuideIcon name="caret" size={16} />
      </summary>
      <div className={styles.foldBody}>
        {draft.planLocked ? (
          <>
            <p {...(datesOpen ? helpAttr('enter-plan-end') : {})}>
              {plan === null || end === null ? '' : `Plan: ${dayLabel(plan, plan.start)} to ${dayLabel(plan, end)}`}
            </p>
            <p className={styles.smallNote}>These dates are fixed because a sheet was printed with them.</p>
          </>
        ) : (
          <>
            <DateField
              id="start"
              label="Day 1: the day I counted this money"
              help={datesOpen ? 'enter-day1' : undefined}
              helpMark={{ entryId: 'W13', term: 'Day 1' }}
              value={draft.start}
              onChange={(value) => onChange(setDraftPlan(draft, value, draft.lengthDays, session), 'start')}
              error={errors.get('start')}
            />
            <PlanEndField
              id="end"
              start={draft.start}
              end={draft.end}
              unsure={draft.unsure}
              onEnd={(value) => onChange(setDraftEnd(draft, value), ['end', 'end-unsure'])}
              onUnsure={(on) => onChange(setDraftUnsure(draft, on), ['end', 'end-unsure'])}
              error={errors.get('end')}
              unsureError={errors.get('end-unsure')}
              level
              help={datesOpen ? { end: 'enter-plan-end', unsure: 'enter-plan-unsure' } : undefined}
              helpMark={{ entryId: 'W18', term: 'plan end' }}
            />
            {plan === null || end === null ? null : (
              <p className={styles.smallNote}>{`Plan end: ${dayLabel(plan, end)}`}</p>
            )}
          </>
        )}
      </div>
    </details>
  )
}

export function WithdrawalsFold(props: {
  draft: EntryDraft
  savedDraft: EntryDraft
  session: Session
  plan: PlanWindow | null
  asOf: string
  asOfValid: boolean
  noteOpen: boolean
  errors: ReadonlyMap<string, string>
  notCounted: ReadonlyMap<string, string>
  onToggleOpen: (open: boolean) => void
  onChangeTime: (time: string) => void
  onSetWithdrawalOn: (w: WithdrawalDraft, on: DayDraft) => void
  onChangeWithdrawal: (key: string, patch: Partial<WithdrawalDraft>, field: string) => void
  onRemoveWithdrawal: (key: string) => void
  onAddWithdrawal: () => void
}): ReactElement {
  const {
    draft,
    savedDraft,
    session,
    plan,
    asOf,
    asOfValid,
    noteOpen,
    errors,
    notCounted,
    onToggleOpen,
    onChangeTime,
    onSetWithdrawalOn,
    onChangeWithdrawal,
    onRemoveWithdrawal,
    onAddWithdrawal,
  } = props
  const boxNames = distinctNames(draft.withdrawals.map(() => 'Withdrawal'))
  const removeNames = distinctNames(draft.withdrawals.map(() => 'Remove this withdrawal'))

  return (
    <details className={styles.fold} open={noteOpen} onToggle={(event) => onToggleOpen(event.currentTarget.open)}>
      <summary className={styles.foldSummary}>
        <span>
          Also add <small>(optional)</small>: time I counted, pay I expect, cash I took out
        </span>
        <GuideIcon name="caret" size={16} />
      </summary>
      <div className={styles.foldBody}>
        <TextField
          id="time"
          label="Time I counted it (optional)"
          hint="Printed on your sheet so you know when you counted. It does not change any figure."
          value={draft.time}
          maxLength={20}
          onChange={onChangeTime}
          error={errors.get('time')}
        />

        <div className={styles.withdrawals} {...helpAttr('enter-withdrawals')}>
          <h3 className={styles.subHeading}>Cash I took out of the card</h3>
          <p className={styles.smallNote}>A withdrawal moves money from the card to cash. Only the fee is lost.</p>
          {draft.withdrawals.map((w, index) => {
            const transfer = transferOf(draft, w.key)
            const base = `w:${w.key}`
            const boxName = boxNames[index]
            const removeName = removeNames[index]
            return (
              <fieldset key={w.key} className={surface.box} aria-label={boxName === 'Withdrawal' ? undefined : boxName}>
                <legend className={surface.boxLegend}>Withdrawal</legend>
                <DayPicker
                  id={`${base}:on`}
                  label="Day I took the cash out"
                  plan={plan}
                  from={asOfValid ? asOf : undefined}
                  value={w.on}
                  onChange={(value) => onSetWithdrawalOn(w, value)}
                  otherDate={{ optionLabel: 'An earlier date', fieldLabel: 'Date I took the cash out' }}
                  error={errors.get(`${base}:on`)}
                />
                <MoneyField
                  id={`${base}:cashReceived`}
                  label="Cash I received"
                  value={w.cashReceived}
                  allowUnknown={false}
                  look="stage"
                  onChange={(value) => onChangeWithdrawal(w.key, { cashReceived: value }, `${base}:cashReceived`)}
                  error={errors.get(`${base}:cashReceived`)}
                />
                <MoneyField
                  id={`${base}:fee`}
                  label="Fee"
                  value={w.fee}
                  allowUnknown
                  look="stage"
                  onChange={(value) => onChangeWithdrawal(w.key, { fee: value }, `${base}:fee`)}
                  error={errors.get(`${base}:fee`)}
                />
                {asksReflected(draft, session, w) ? (
                  <StatusChoice
                    id={`${base}:reflected`}
                    legend="Do my cash and card amounts above already include this withdrawal?"
                    options={[
                      { value: 'yes', label: reflectedWords.yes },
                      { value: 'no', label: reflectedWords.no },
                    ]}
                    value={w.reflected === null ? null : w.reflected ? 'yes' : 'no'}
                    onChange={(value) => onChangeWithdrawal(w.key, { reflected: value === 'yes' }, `${base}:reflected`)}
                    error={errors.get(`${base}:reflected`)}
                  />
                ) : null}
                {transfer === null ? null : transfer.kind === 'included' ? (
                  <p>The balances already include this withdrawal. Nothing more is taken off.</p>
                ) : (
                  <p>
                    {'After this transfer: cash '}
                    <ProjectedFigure money={transfer.cash} />
                    {', card '}
                    <ProjectedFigure money={transfer.card} />
                    {transfer.fee === null ? '.' : `. Only the ${transfer.fee} fee is lost.`}
                    <ProjectedLines moneys={[transfer.cash, transfer.card]} />
                  </p>
                )}
                {w.id !== null && notCounted.has(w.id) && stillSaved(draft, savedDraft, w.key) ? (
                  <p>{notCounted.get(w.id)}</p>
                ) : null}
                <button
                  type="button"
                  className={controls.plain}
                  aria-label={removeName === 'Remove this withdrawal' ? undefined : removeName}
                  onClick={() => onRemoveWithdrawal(w.key)}
                >
                  Remove this withdrawal
                </button>
              </fieldset>
            )
          })}
          <button type="button" id={ADD_WITHDRAWAL_ID} className={controls.plain} onClick={onAddWithdrawal}>
            Add a withdrawal
          </button>
        </div>
      </div>
    </details>
  )
}
