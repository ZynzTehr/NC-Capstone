// src/features/resume/continue-sections.tsx
// Numbered sheet-entry form sections for ContinueScreen (plan, money, bank, withdrawals, pay, costs, owed, hardship, actions).
import type { ReactElement, ReactNode } from 'react'
import controls from '../../design/primitives/controls.module.css'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import { distinctNames } from '../../design/primitives/distinct-names'
import { bankCounted } from '../../design/primitives/forms/bank-draft'
import { BankFields } from '../../design/primitives/forms/bank-section'
import { COSTS_LINE } from '../../design/primitives/forms/cost-draft'
import { CostsSection } from '../../design/primitives/forms/costs-section'
import { payField } from '../../design/primitives/forms/income-draft'
import { PaySection } from '../../design/primitives/forms/pay-section'
import { MoneyField } from '../../design/primitives/money-field'
import { StatusChoice } from '../../design/primitives/status-choice'
import enter from '../../design/primitives/surface.module.css'
import { TextField } from '../../design/primitives/text-field'
import { cardAccessWords, dayLabel, MAX_ACTIONS, type CardAccess } from '../../domain'
import { ActionBlockView, HardshipBlockView, OwedBlock, WithdrawalBlock } from './blocks'
import { setContinueLength, setContinuePlan } from './continue-form'
import { continueWords } from './continue-words'
import {
  ADD_ACTION_ID,
  ADD_HARDSHIP_ID,
  ADD_OWED_ID,
  ADD_WITHDRAWAL_ID,
  type ContinueFormState,
} from './use-continue-form'

const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']

function Section(props: { id: string; heading: string; line?: string; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`continue-${props.id}`} className={enter.section}>
      <h2 id={`continue-${props.id}`} className={enter.sectionHeading}>
        {props.heading}
      </h2>
      {props.line === undefined ? null : <p>{props.line}</p>}
      {props.children}
    </section>
  )
}

export function ContinueFormSections(props: { form: ContinueFormState }): ReactElement {
  const { form } = props
  const { draft, errors, plan, asOf, end, cardUsable, today } = form
  const noCard = draft.card.choice === 'noCard'
  const boxNames = {
    withdrawal: distinctNames(draft.withdrawals.map(() => continueWords.withdrawalLegend)),
    owed: distinctNames(draft.stillOwed.map(() => continueWords.owedLegend)),
    actions: distinctNames(draft.actions.map(() => continueWords.actionLegend)),
  }
  const removeNames = {
    withdrawal: distinctNames(draft.withdrawals.map(() => continueWords.removeWithdrawal)),
    owed: distinctNames(draft.stillOwed.map(() => continueWords.removeOwed)),
    hardship: draft.hardship === null ? undefined : continueWords.removeHardship,
    actions: distinctNames(draft.actions.map(() => continueWords.removeAction)),
  }

  return (
    <>
      <Section id="plan" heading={continueWords.planHeading}>
        <DateField
          id="start"
          label={continueWords.line1}
          value={draft.start}
          onChange={(value) => form.change(setContinuePlan(draft, value, draft.lengthDays), ['start', 'asOf'])}
          error={errors.get('start')}
        />
        <TextField
          id="lengthDays"
          label={continueWords.line2}
          hint={continueWords.line2Hint}
          value={draft.lengthText}
          maxLength={10}
          inputMode="numeric"
          onChange={(value) => form.change(setContinueLength(draft, value), ['lengthDays', 'asOf'])}
          error={errors.get('lengthDays')}
        />
        {plan === null || end === null ? null : <p>{`Plan end: ${dayLabel(plan, end)}`}</p>}
        <DayPicker
          id="asOf"
          label={continueWords.line3}
          hint={continueWords.line3Hint}
          plan={plan}
          value={draft.asOf}
          onChange={(value) => form.change({ ...draft, asOf: value }, ['asOf'])}
          error={errors.get('asOf')}
        />
      </Section>

      <Section id="money" heading={continueWords.moneyHeading}>
        <MoneyField
          id="cash"
          label={continueWords.line4}
          value={draft.cash}
          allowUnknown
          onChange={(value) => form.change({ ...draft, cash: value }, ['cash'])}
          error={errors.get('cash')}
        />
        <MoneyField
          id="card"
          label={continueWords.line5}
          value={draft.card}
          allowUnknown
          allowNoCard
          onChange={(value) => form.change({ ...draft, card: value }, ['card', 'cardAccess'])}
          error={errors.get('card')}
        />
        {noCard ? null : (
          <StatusChoice
            id="cardAccess"
            legend={continueWords.line6}
            options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
            value={draft.cardAccess}
            onChange={(value) =>
              form.change({ ...draft, cardAccess: ACCESS_ORDER.find((entry) => entry === value) ?? null }, [
                'cardAccess',
              ])
            }
            error={errors.get('cardAccess')}
          />
        )}
      </Section>

      <Section id="bank" heading={continueWords.bankHeading} line={continueWords.bankIntro}>
        <BankFields
          bank={draft.bank}
          errors={new Map(errors)}
          onChange={(bank, field) => form.change({ ...draft, bank }, [field])}
        />
      </Section>

      <Section id="withdrawals" heading={continueWords.withdrawalsHeading} line={continueWords.withdrawalsIntro}>
        {draft.withdrawals.map((row, index) => (
          <WithdrawalBlock
            key={row.key}
            names={{ box: boxNames.withdrawal[index], remove: removeNames.withdrawal[index] }}
            row={row}
            plan={plan}
            asOf={asOf}
            errors={errors}
            onChange={(patch, field) =>
              form.change(
                { ...draft, withdrawals: draft.withdrawals.map((w) => (w.key === row.key ? { ...w, ...patch } : w)) },
                [field],
              )
            }
            onRemove={() => {
              form.keep({ ...draft, withdrawals: draft.withdrawals.filter((w) => w.key !== row.key) })
              form.dropFields(`w:${row.key}:`)
              form.setFocus(ADD_WITHDRAWAL_ID)
            }}
          />
        ))}
        <button type="button" id={ADD_WITHDRAWAL_ID} className={controls.plain} onClick={form.addWithdrawal}>
          {continueWords.addWithdrawal}
        </button>
      </Section>

      <Section id="pay" heading={continueWords.payHeading} line={continueWords.payIntro}>
        <p>{continueWords.payOrder}</p>
        <PaySection
          incomes={draft.incomes}
          plan={plan}
          errors={errors}
          onAdd={form.addIncome}
          onRemove={form.removeIncome}
          onChange={(index, patch, name) =>
            form.change(
              {
                ...draft,
                incomes: draft.incomes.map((income, at) => (at === index ? { ...income, ...patch } : income)),
              },
              [payField(index, name)],
            )
          }
        />
      </Section>

      <Section id="costs" heading={continueWords.costsHeading} line={continueWords.costsIntro}>
        <p>{COSTS_LINE}</p>
        <CostsSection
          costs={draft.costs}
          plan={plan}
          errors={new Map(errors)}
          open={form.openCost}
          onOpen={(key) => {
            form.setOpenCost([key])
            form.setFocus(`c:${key}:label`)
          }}
          onClose={(key) => {
            form.setOpenCost(form.openCost.filter((other) => other !== key))
            form.setFocus(`c:${key}:change`)
          }}
          onChange={form.changeCost}
          onRemove={form.removeCost}
          onAdd={form.addCost}
          cardUsable={cardUsable}
          bankCounted={bankCounted(draft.bank)}
          locked={new Map()}
          onOpenRequest={() => undefined}
          firstLine={9}
          dayOfMonthField
        />
      </Section>

      <Section id="owed" heading={continueWords.owedHeading} line={continueWords.owedIntro}>
        {draft.stillOwed.map((row, index) => (
          <OwedBlock
            key={row.key}
            names={{ box: boxNames.owed[index], remove: removeNames.owed[index] }}
            row={row}
            draft={draft}
            plan={plan}
            asOf={asOf}
            errors={errors}
            onChange={(patch, field) =>
              form.change(
                { ...draft, stillOwed: draft.stillOwed.map((s) => (s.key === row.key ? { ...s, ...patch } : s)) },
                [field],
              )
            }
            onRemove={() => {
              form.keep({ ...draft, stillOwed: draft.stillOwed.filter((s) => s.key !== row.key) })
              form.dropFields(`s:${row.key}:`)
              form.setFocus(ADD_OWED_ID)
            }}
          />
        ))}
        <button
          type="button"
          id={ADD_OWED_ID}
          className={controls.plain}
          aria-describedby={form.addErrors.owed ? 's:add-error' : undefined}
          onClick={form.addOwed}
        >
          {continueWords.addOwed}
        </button>
        {form.addErrors.owed ? (
          <p id="s:add-error" tabIndex={-1}>
            {continueWords.noOwedCost}
          </p>
        ) : null}
      </Section>

      <Section id="requests" heading={continueWords.requestsHeading} line={continueWords.requestsIntro}>
        {draft.hardship !== null ? (
          <HardshipBlockView
            names={{ remove: removeNames.hardship }}
            block={draft.hardship}
            draft={draft}
            plan={plan}
            errors={errors}
            onChange={(patch, fields) =>
              form.change(
                { ...draft, hardship: draft.hardship === null ? null : { ...draft.hardship, ...patch } },
                fields,
              )
            }
            onChangeExtra={(key, patch, field) =>
              form.change(
                {
                  ...draft,
                  hardship:
                    draft.hardship === null
                      ? null
                      : {
                          ...draft.hardship,
                          extras: draft.hardship.extras.map((x) => (x.key === key ? { ...x, ...patch } : x)),
                        },
                },
                [field],
              )
            }
            onAddExtra={form.addHardshipExtra}
            onRemoveExtra={form.removeHardshipExtra}
            onRemove={() => {
              form.keep({ ...draft, hardship: null })
              form.dropFields('h:')
              form.setFocus(ADD_HARDSHIP_ID)
            }}
          />
        ) : (
          <>
            <button
              type="button"
              id={ADD_HARDSHIP_ID}
              className={controls.plain}
              aria-describedby={form.addErrors.hardship ? 'h:add-error' : undefined}
              onClick={form.addHardship}
            >
              {continueWords.addHardship}
            </button>
            {form.addErrors.hardship ? (
              <p id="h:add-error" tabIndex={-1}>
                {continueWords.noHardshipCost}
              </p>
            ) : null}
          </>
        )}
      </Section>

      <Section id="actions" heading={continueWords.actionsHeading} line={continueWords.actionsIntro}>
        {draft.actions.map((block, index) => (
          <ActionBlockView
            key={block.key}
            names={{ box: boxNames.actions[index], remove: removeNames.actions[index] }}
            block={block}
            today={today}
            plan={plan}
            errors={errors}
            onChange={(record, field) =>
              form.change(
                { ...draft, actions: draft.actions.map((a) => (a.key === block.key ? { ...a, record } : a)) },
                field === `act:${block.key}:subject`
                  ? [field, `act:${block.key}:route`, `act:${block.key}:channel`]
                  : field === `act:${block.key}:route`
                    ? [field, `act:${block.key}:channel`]
                    : [field],
              )
            }
            onRemove={() => {
              form.keep({ ...draft, actions: draft.actions.filter((a) => a.key !== block.key) })
              form.dropFields(`act:${block.key}:`)
              form.setFocus(ADD_ACTION_ID)
            }}
          />
        ))}
        {draft.actions.length >= MAX_ACTIONS ? (
          <p>{continueWords.actionsFull}</p>
        ) : (
          <button type="button" id={ADD_ACTION_ID} className={controls.plain} onClick={form.addAction}>
            {continueWords.addAction}
          </button>
        )}
      </Section>
    </>
  )
}
