// src/features/spending-plan/update.tsx
// The Update from today screen: a new count on a later day, the costs due before it and the costs due on it. Nothing
// typed here reaches the session until Update my money picture is pressed and every command is accepted.
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  addDays,
  cardAccessWords,
  dayLabel,
  MAX_PLAN_DAYS,
  planWindow,
  reflectedWords,
  type CardAccess,
  type PlanWindow,
} from '../../domain'
import { CheckList } from '../../design/primitives/check-list'
import controls from '../../design/primitives/controls.module.css'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import { errorSummaryClass } from '../../design/primitives/field-error'
import type { DayDraft, MoneyDraft } from '../../design/primitives/field-values'
import { focusField } from '../../design/primitives/focus-field'
import { MoneyField } from '../../design/primitives/money-field'
import { StatusChoice } from '../../design/primitives/status-choice'
import { TextField } from '../../design/primitives/text-field'
import { useUpdateDraft } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { draftFor, type UpdateDraftSlot } from '../../app/update-slot'
import { BankFields } from '../../design/primitives/forms/bank-section'
import { errorSummary } from '../../design/primitives/forms/field-errors'
import {
  extendedLength,
  newUpdateDraft,
  payLinesOf,
  planLimitLabel,
  setCardLine,
  setExtend,
  setExtendEnd,
  setFutureAnswer,
  setPaidKeys,
  setPastChoice,
  setPastOn,
  setPastWhen,
  setSameDayAnswer,
  setUpdateDay,
  submitUpdate,
  updateRows,
  type PastChoice,
  type UpdateDraft,
} from './update-form'
import styles from './update.module.css'
import { updateWords } from './update-words'

const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

function pastChoiceOf(value: string): PastChoice | 'notSure' {
  if (value === 'paid' || value === 'stillOwed' || value === 'drop') return value
  return 'notSure'
}

function Section(props: { id: string; heading: string; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`update-${props.id}`} className={styles.section}>
      <h2 id={`update-${props.id}`} className={styles.sectionHeading}>
        {props.heading}
      </h2>
      {props.children}
    </section>
  )
}

export function Update(): ReactElement {
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const update = useUpdateDraft()
  const [slot, setSlot] = useState<UpdateDraftSlot>(() =>
    draftFor(update.read(), session, () => newUpdateDraft(session, todayLocal())),
  )
  const [errors, setErrors] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  const pendingFocus = useRef<string | null>(null)
  const { draft } = slot

  useEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    pendingFocus.current = null
    focusField(key)
  })

  const keep = (next: UpdateDraft): void => {
    const written: UpdateDraftSlot = { ...slot, draft: next }
    setSlot(written)
    update.write(written)
  }
  /** Removes the errors whose key `names` accepts, and empties the summary when none is left. */
  const clear = (names: (key: string) => boolean): void => {
    if (![...errors.keys()].some(names)) return
    const rest = new Map([...errors].filter(([key]) => !names(key)))
    setErrors(rest)
    if (rest.size === 0) setSummary('')
  }
  const change = (next: UpdateDraft, names: (key: string) => boolean): void => {
    keep(next)
    clear(names)
  }

  const rows = updateRows(draft, session)
  const stored: PlanWindow | null = session.plan
  if (stored === null) throw new RangeError('update: the session has no plan')
  const { plan, previous, asOf } = rows
  const end = planWindow(stored).end
  const limit = planLimitLabel(stored.start)
  const grown = extendedLength(draft, stored)
  const grownPlan: PlanWindow | null = grown === null ? null : { start: stored.start, lengthDays: grown }
  const lastDay = addDays(stored.start, MAX_PLAN_DAYS - 1)
  const labelOfCost = (costId: string): string => session.costs.find((c) => c.id === costId)?.label ?? costId
  // A monthly cost has no "Take it off my list" because dropping it would drop the months to come. It is not part of a
  // request, so the line about a request is not shown for it.
  const isMonthly = (costId: string): boolean =>
    session.costs.some((c) => c.id === costId && c.schedule.kind === 'monthly')

  const review = (): void => {
    const result = submitUpdate(draft, session)
    if (!result.ok) {
      setErrors(new Map(result.errors.map((error) => [error.field, error.message])))
      setSummary(errorSummary(result.errors.length))
      const first = result.errors[0]
      if (first !== undefined) pendingFocus.current = first.field
      return
    }
    for (const command of result.commands) {
      if (!dispatch(command).ok) {
        setSummary(updateWords.saveFailed)
        return
      }
    }
    update.drop()
    navigate('picture')
  }

  const onDay = (value: DayDraft): void =>
    change(
      setUpdateDay(draft, session, value),
      (key) =>
        key === 'day' ||
        key === 'replace' ||
        key === 'extend' ||
        key === 'extendEnd' ||
        key === 'paid' ||
        /^[wp]:/.test(key),
    )
  const onExtend = (value: string): void =>
    change(
      setExtend(draft, session, value === 'yes'),
      (key) => key === 'extend' || key === 'extendEnd' || key === 'day' || key.startsWith('p:'),
    )
  const onExtendEnd = (value: string): void =>
    change(setExtendEnd(draft, session, value), (key) => key === 'extendEnd' || key === 'day' || key.startsWith('p:'))
  const onCard = (value: MoneyDraft): void =>
    change(setCardLine(draft, { card: value }), (key) => key === 'card' || key === 'cardAccess' || key.startsWith('w:'))
  const onAccess = (value: string): void =>
    change(
      setCardLine(draft, { cardAccess: pick(ACCESS_ORDER, value) }),
      (key) => key === 'card' || key === 'cardAccess' || key.startsWith('w:'),
    )
  const onPastAnswer = (key: string, value: string): void =>
    change(
      setPastChoice(draft, key, pastChoiceOf(value)),
      (name) => name === `p:${key}:answer` || name === `p:${key}:when` || name === `p:${key}:on`,
    )

  const showLists = rows.state === 'inside' && asOf !== null
  const asOfLabel = asOf === null ? '' : dayLabel(plan, asOf)
  return (
    <>
      <ScreenHeading>{updateWords.heading}</ScreenHeading>
      <p>{updateWords.intro}</p>
      <p>{updateWords.replacesLine}</p>
      <p>{updateWords.lastCount(dayLabel(stored, previous))}</p>

      <Section id="day" heading={updateWords.dayHeading}>
        <DayPicker
          id="day"
          label={updateWords.dayLabel}
          plan={stored}
          from={previous}
          value={draft.day}
          onChange={onDay}
          otherDate={{ optionLabel: updateWords.anotherDate, fieldLabel: updateWords.anotherDateField }}
          error={errors.get('day')}
        />
        {rows.storedState === 'afterEndCanExtend' || rows.storedState === 'afterEnd' ? (
          <>
            <p>
              {rows.storedState === 'afterEndCanExtend'
                ? updateWords.canExtendNotice(dayLabel(stored, end), limit)
                : updateWords.afterEndNotice(dayLabel(stored, end), limit)}
            </p>
            <button type="button" className={controls.plain} onClick={() => navigate('clear')}>
              {updateWords.newPlan}
            </button>
          </>
        ) : null}
        {rows.asksReplace ? (
          <CheckList
            id="replace"
            legend={updateWords.replaceLegend}
            hint={updateWords.replaceHint}
            options={[{ value: 'replace', label: updateWords.replaceOption(dayLabel(stored, previous)) }]}
            values={draft.replace ? ['replace'] : []}
            onChange={(values) => change({ ...draft, replace: values.includes('replace') }, (key) => key === 'replace')}
            error={errors.get('replace')}
          />
        ) : null}
        <TextField
          id="time"
          label={updateWords.timeLabel}
          value={draft.time}
          maxLength={20}
          onChange={(value) => change({ ...draft, time: value }, (key) => key === 'time')}
          error={errors.get('time')}
        />
      </Section>

      <Section id="plan" heading={updateWords.planHeading}>
        {stored.lengthDays < MAX_PLAN_DAYS ? (
          <>
            <p>{updateWords.planLine(dayLabel(stored, stored.start), dayLabel(stored, end))}</p>
            <StatusChoice
              id="extend"
              help="update-extend"
              legend={updateWords.extendLegend}
              options={[
                { value: 'no', label: updateWords.extendNo(dayLabel(stored, end)) },
                { value: 'yes', label: updateWords.extendYes },
              ]}
              value={draft.extend ? 'yes' : 'no'}
              onChange={onExtend}
              error={errors.get('extend')}
            />
            {draft.extend ? (
              <DateField
                id="extendEnd"
                label={updateWords.extendDateLabel}
                hint={updateWords.extendDateHint(dayLabel(stored, end), limit)}
                value={draft.extendEnd}
                min={addDays(end, 1)}
                max={lastDay}
                onChange={onExtendEnd}
                error={errors.get('extendEnd')}
              />
            ) : null}
            {grownPlan === null || grown === null ? null : (
              <>
                <p>
                  {updateWords.addedLine(
                    String(grown - stored.lengthDays),
                    dayLabel(grownPlan, addDays(end, 1)),
                    dayLabel(grownPlan, planWindow(grownPlan).end),
                  )}
                </p>
                <p>{updateWords.extendEffect(dayLabel(grownPlan, planWindow(grownPlan).end))}</p>
              </>
            )}
          </>
        ) : (
          <p>{updateWords.planLineLongest(dayLabel(stored, stored.start), dayLabel(stored, end))}</p>
        )}
      </Section>

      <Section id="money" heading={updateWords.moneyHeading}>
        <MoneyField
          id="cash"
          label={updateWords.cashLegend}
          value={draft.cash}
          allowUnknown
          onChange={(value) => change({ ...draft, cash: value }, (key) => key === 'cash')}
          error={errors.get('cash')}
        />
        <MoneyField
          id="card"
          label={updateWords.cardLegend}
          value={draft.card}
          allowUnknown
          allowNoCard
          onChange={onCard}
          error={errors.get('card')}
        />
        {draft.card.choice === 'noCard' ? null : (
          <StatusChoice
            id="cardAccess"
            legend={updateWords.accessLegend}
            hint={updateWords.accessHint}
            options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
            value={draft.cardAccess}
            onChange={onAccess}
            error={errors.get('cardAccess')}
          />
        )}
      </Section>

      <Section id="bank" heading={updateWords.bankHeading}>
        <p>{updateWords.bankLine}</p>
        <BankFields
          bank={draft.bank}
          errors={errors}
          hint={false}
          onChange={(bank, field) => change({ ...draft, bank }, (key) => key === field)}
        />
      </Section>

      {showLists && (rows.sameDay.length > 0 || rows.future.length > 0) ? (
        <Section id="withdrawals" heading={updateWords.withdrawalsHeading}>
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
                onChange={(value) => change(setSameDayAnswer(draft, row.id, value === 'yes'), (key) => key === id)}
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
                onChange={(value) => change(setFutureAnswer(draft, row.id, value === 'keep'), (key) => key === id)}
                error={errors.get(id)}
              />
            )
          })}
        </Section>
      ) : null}

      {showLists && rows.past.length > 0 ? (
        <Section id="past" heading={updateWords.pastHeading}>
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
                        change(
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
                          change(setPastOn(draft, row.key, value), (key) => key === `p:${row.key}:on`)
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
        </Section>
      ) : null}

      {showLists && rows.today.length > 0 ? (
        <Section id="today" heading={updateWords.todayHeading}>
          <CheckList
            id="paid"
            legend={updateWords.paidLegend}
            hint={updateWords.paidHint(asOfLabel)}
            options={rows.today.map((row) => ({ value: row.key, label: row.label }))}
            values={draft.paid}
            onChange={(values) => change(setPaidKeys(draft, values), (key) => key === 'paid')}
            error={errors.get('paid')}
          />
        </Section>
      ) : null}

      <Section id="pay" heading={updateWords.payHeading}>
        <p>{updateWords.payStep}</p>
        {payLinesOf(session, plan).map((line, index) => (
          <p key={`${index}-${line}`}>{line}</p>
        ))}
      </Section>

      <output className={`${styles.summary} ${errorSummaryClass}`}>{summary}</output>
      <button type="button" className={controls.primary} onClick={review}>
        {updateWords.primary}
      </button>
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('enter')}>
        {updateWords.changeCosts}
      </button>
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('picture')}>
        {updateWords.back}
      </button>
    </>
  )
}
