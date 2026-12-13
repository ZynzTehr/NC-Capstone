// src/ui/screens/card-bill/card-bill.tsx
// The Ask about my card bill screen. Draft and wording live in memory in the card-bill holder and never leave memory.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import {
  debtOwedNote,
  hardshipTemplate,
  hardshipWordingMaxLength,
  hardshipWordingMaxLines,
  notReliefHeading,
  notReliefLines,
  unknownTermsLine,
  zeroBufferLine,
  type HardshipView,
} from '../../../packages/content/index'
import {
  assignedWords,
  CHANGE_PAY_BUTTON,
  costKindWords,
  dateWithYear,
  dayLabel,
  formatAmount,
  hardshipQuestionIds,
  hardshipStatusMeanings,
  hardshipStatusOrder,
  hardshipTag,
  hardshipTopicWords,
  issuerWords,
  MAX_REPORTED_EXTRAS,
  permittedWords,
  toForecastInput,
  type AssignedPocket,
  type CostKind,
  type DatedCost,
  type HardshipStatus,
  type PermittedMethod,
  type PlanWindow,
} from '../../../packages/domain'
import { hardshipBranchRows, hardshipPayNote, type HardshipWording } from '../../../packages/sheets/index'
import { CheckList } from '../../parts/check-list'
import controls from '../../parts/controls.module.css'
import { DateField } from '../../parts/date-field'
import { DayPicker } from '../../parts/day-picker'
import { distinctNames } from '../../parts/distinct-names'
import type { DayDraft } from '../../parts/field-values'
import { focusField } from '../../parts/focus-field'
import { ExternalLink } from '../../parts/external-link'
import { MoneyField } from '../../parts/money-field'
import { ProjectedAmount } from '../../parts/projected-amount'
import { SourceIndex } from '../../parts/source-index'
import { StatusChoice } from '../../parts/status-choice'
import { TextArea } from '../../parts/text-area'
import { PAY_NAMED, useCardBill, useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { errorSummary, PERMITTED_ORDER, type FieldError } from '../enter/entry-form'
import {
  nextExtraKey,
  submitBill,
  submitTerms,
  toCardBillDraft,
  type BillDraft,
  type CardBillDraft,
  type ExtraDraft,
  type TermsDraft,
} from './card-bill-form'
import { billOf, linksFor, modeOf } from './card-bill-state'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'

type ReadyView = Extract<HardshipView, { reasons: unknown }>

const ISSUER_ORDER: ('original' | 'other' | 'unknown')[] = ['original', 'other', 'unknown']
const ASSIGNED_ORDER: AssignedPocket[] = ['cash', 'card', 'unassigned']
const REMOVE_BUTTON_ID = 'remove-request'
const REMOVE_KEEP_ID = 'remove-keep'
const EXTRA_ADD_ID = 'extra-add'

function pick<T extends string>(order: readonly T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

function formatBillDate(plan: PlanWindow | null, date: string): string {
  return plan !== null ? dayLabel(plan, date) : dateWithYear(date)
}

function dueLineOf(bill: DatedCost, plan: PlanWindow | null): string {
  const { schedule } = bill
  if (schedule.kind === 'once') {
    return schedule.on.kind === 'known' ? formatBillDate(plan, schedule.on.date) : 'No date yet'
  }
  if (schedule.kind === 'daily') {
    const end = schedule.last.kind === 'planEnd' ? 'plan end' : formatBillDate(plan, schedule.last.date)
    return `Every day from ${formatBillDate(plan, schedule.first)} through ${end}`
  }
  if (schedule.kind === 'weekly') {
    const end = schedule.last === undefined ? '' : ` through ${formatBillDate(plan, schedule.last)}`
    return `Every week from ${formatBillDate(plan, schedule.first)}${end}`
  }
  const end = schedule.last === undefined ? '' : ` through ${formatBillDate(plan, schedule.last)}`
  return `Every month from ${formatBillDate(plan, schedule.first)}${end}`
}

function BillLines(props: { bill: DatedCost; plan: PlanWindow | null }): ReactElement {
  const { bill, plan } = props
  const amountPrefix = bill.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther
  return (
    <ul className={styles.billLines}>
      <li>{bill.label}</li>
      <li>{`${amountPrefix}: ${formatAmount(bill.amount)}`}</li>
      <li>{`Due: ${dueLineOf(bill, plan)}`}</li>
      <li>{`Can be paid by: ${permittedWords[bill.permitted]}`}</li>
      <li>{`Paid from: ${assignedWords[bill.assigned]}`}</li>
      {bill.kind === 'currentCardMinimum' && bill.issuer !== 'notApplicable' ? (
        <li>{`Bill from: ${issuerWords[bill.issuer]}`}</li>
      ) : null}
    </ul>
  )
}

function DayInput(props: {
  id: string
  label: string
  plan: PlanWindow | null
  value: DayDraft
  onChange: (value: DayDraft) => void
  otherFieldLabel: string
  unknownLabel?: string
  noPlanHint?: string
  error?: string
}): ReactElement {
  const { id, label, plan, value, onChange, otherFieldLabel, unknownLabel, noPlanHint, error } = props
  if (plan === null) {
    const text = value.kind === 'day' || value.kind === 'other' ? value.date : ''
    return (
      <DateField
        id={id}
        label={label}
        hint={noPlanHint}
        value={text}
        onChange={(date) => onChange({ kind: 'other', date })}
        error={error}
      />
    )
  }
  return (
    <DayPicker
      id={id}
      label={label}
      plan={plan}
      value={value}
      onChange={onChange}
      otherDate={{ optionLabel: words.outsideOption, fieldLabel: otherFieldLabel }}
      unknownLabel={unknownLabel}
      error={error}
    />
  )
}

function ReadyCardBill(props: { view: ReadyView }): ReactElement {
  const { view } = props
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const { subject } = useMemory()
  const cardBill = useCardBill()
  const bill = billOf(session, subject.costId)
  const baseMode = modeOf(session, bill)

  const [editingBill, setEditingBill] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [draft, setDraft] = useState<CardBillDraft>(() => {
    const held = cardBill.readDraft()
    return held !== null && held.session === session ? held.draft : toCardBillDraft(session, bill)
  })
  const [wording, setWording] = useState<HardshipWording>(() => {
    const held = cardBill.readWording()
    return held ?? { text: view.defaultWording, reasonId: null }
  })
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [summary, setSummary] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const target = pendingFocus.current
    if (target === null) return
    pendingFocus.current = null
    focusField(target)
  })

  const mode = editingBill && baseMode !== 'request' ? 'form' : baseMode
  const { plan } = session

  const clearErrors = (fields: string[]): void => {
    if (fields.length === 0) return
    const next = new Map(errors)
    let changed = false
    for (const field of fields) {
      if (next.delete(field)) changed = true
    }
    if (changed) {
      setErrors(next)
      if (next.size === 0) setSummary('')
    }
  }

  const updateDraft = (next: CardBillDraft, clear: string[] = []): void => {
    setDraft(next)
    cardBill.writeDraft({ draft: next, session })
    setStatusMessage('')
    clearErrors(clear)
  }

  const updateBill = (patch: Partial<BillDraft>, clear: string[] = []): void => {
    updateDraft({ ...draft, bill: { ...draft.bill, ...patch } }, clear)
  }

  const updateTerms = (patch: Partial<TermsDraft>, clear: string[] = []): void => {
    updateDraft({ ...draft, terms: { ...draft.terms, ...patch } }, clear)
  }

  const updateWording = (next: HardshipWording): void => {
    setWording(next)
    setStatusMessage('')
    if (next.text === view.defaultWording && next.reasonId === null) cardBill.dropWording()
    else cardBill.writeWording(next)
  }

  const fail = (list: FieldError[]): void => {
    setErrors(new Map(list.map((error) => [error.field, error.message])))
    setSummary(errorSummary(list.length))
    setStatusMessage('')
    const first = list[0]
    if (first !== undefined) pendingFocus.current = first.field
  }

  const onSaveBill = (): void => {
    const result = submitBill(draft.bill, session)
    if (!result.ok) {
      fail(result.errors)
      return
    }
    for (const command of result.commands) {
      const applied = dispatch(command)
      if (!applied.ok) return
    }
    setErrors(new Map())
    setSummary('')
    setEditingBill(false)
    navigate('card-bill', { costId: result.costId })
  }

  const onSaveTerms = (andPrint: boolean): void => {
    const result = submitTerms(draft.terms, session)
    if (!result.ok) {
      fail(result.errors)
      return
    }
    let latest = session
    for (const command of result.commands) {
      const applied = dispatch(command)
      if (!applied.ok) return
      latest = applied.session
    }
    setErrors(new Map())
    setSummary('')
    const nextDraft = toCardBillDraft(latest, billOf(latest, subject.costId))
    setDraft(nextDraft)
    cardBill.writeDraft({ draft: nextDraft, session: latest })
    if (andPrint) {
      navigate('sheet', { sheet: { kind: 'hardshipRequest', ref: null } })
      return
    }
    setStatusMessage(words.savedLine)
  }

  const onRemoveYes = (): void => {
    const applied = dispatch({ type: 'removeHardshipRequest' })
    if (!applied.ok) return
    cardBill.dropWording()
    setWording({ text: view.defaultWording, reasonId: null })
    setConfirmRemove(false)
    setErrors(new Map())
    setSummary('')
    setStatusMessage('')
    const nextBill = billOf(applied.session, subject.costId)
    const nextDraft = toCardBillDraft(applied.session, nextBill)
    setDraft(nextDraft)
    cardBill.writeDraft({ draft: nextDraft, session: applied.session })
    pendingFocus.current = 'c:bill:kind'
  }

  const onChangeStatus = (value: string): void => {
    const status = pick(hardshipStatusOrder, value)
    if (status === null) return
    const saved = toCardBillDraft(session, bill).terms
    updateTerms(
      {
        status,
        confirmedPayment: saved.confirmedPayment,
        confirmedFrom: saved.confirmedFrom,
        confirmedThrough: saved.confirmedThrough,
        confirmedOn: saved.confirmedOn,
      },
      ['status', 'confirmed:payment', 'confirmed:from', 'confirmed:through', 'confirmed:on'],
    )
  }

  const onAddExtra = (): void => {
    const key = nextExtraKey(draft.terms.extras)
    const nextExtra: ExtraDraft = {
      key,
      amount: { text: '', choice: 'typed' },
      on: plan === null ? { kind: 'other', date: '' } : { kind: 'none' },
    }
    updateTerms({ extras: [...draft.terms.extras, nextExtra] })
    pendingFocus.current = `extra:${key}:amount`
  }

  const onRemoveExtra = (key: string): void => {
    updateTerms({ extras: draft.terms.extras.filter((extra) => extra.key !== key) }, [
      `extra:${key}:amount`,
      `extra:${key}:on`,
    ])
    pendingFocus.current = EXTRA_ADD_ID
  }

  const onChangeExtra = (key: string, patch: Partial<ExtraDraft>, clear: string[]): void => {
    updateTerms(
      { extras: draft.terms.extras.map((extra) => (extra.key === key ? { ...extra, ...patch } : extra)) },
      clear,
    )
  }

  const onChangeAnswers = (): void => {
    const fresh = toCardBillDraft(session, bill)
    setDraft(fresh)
    cardBill.writeDraft({ draft: fresh, session })
    setErrors(new Map())
    setSummary('')
    setStatusMessage('')
    setEditingBill(true)
    pendingFocus.current = 'c:bill:kind'
  }

  if (mode === 'form') {
    const { bill: billDraft } = draft
    const amountLabel = billDraft.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther
    return (
      <>
        {view.intro.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <section className={styles.section} aria-labelledby="card-bill-about">
          <h2 id="card-bill-about" className={styles.sectionHeading}>
            {words.sectionBill}
          </h2>
          <StatusChoice
            id="c:bill:kind"
            legend={words.kindLegend}
            hint={words.kindHint}
            options={words.kindOptions.map((value) => ({ value, label: costKindWords[value] }))}
            value={billDraft.kind}
            onChange={(value) => {
              const kind = pick<CostKind>(words.kindOptions, value)
              if (kind === null) return
              updateBill({ kind, issuer: kind === 'currentCardMinimum' ? billDraft.issuer : null }, [
                'c:bill:kind',
                'c:bill:issuer',
              ])
            }}
            error={errors.get('c:bill:kind')}
          />
          {billDraft.kind === 'currentCardMinimum' ? (
            <StatusChoice
              id="c:bill:issuer"
              legend={words.issuerLegend}
              options={ISSUER_ORDER.map((value) => ({ value, label: issuerWords[value] }))}
              value={billDraft.issuer}
              onChange={(value) => {
                const issuer = pick(ISSUER_ORDER, value)
                if (issuer !== null) updateBill({ issuer }, ['c:bill:issuer'])
              }}
              error={errors.get('c:bill:issuer')}
            />
          ) : null}
          <MoneyField
            id="c:bill:amount"
            label={amountLabel}
            value={billDraft.amount}
            allowUnknown
            onChange={(amount) => updateBill({ amount }, ['c:bill:amount'])}
            error={errors.get('c:bill:amount')}
          />
          {plan === null ? (
            <DateField
              id="c:bill:on"
              label={words.dueNoPlanLabel}
              hint={words.dueNoPlanHint}
              value={billDraft.due.kind === 'day' || billDraft.due.kind === 'other' ? billDraft.due.date : ''}
              onChange={(date) => updateBill({ due: { kind: 'other', date } }, ['c:bill:on'])}
              error={errors.get('c:bill:on')}
            />
          ) : (
            <DayPicker
              id="c:bill:on"
              label={words.dueLabel}
              plan={plan}
              value={billDraft.due}
              onChange={(due) => updateBill({ due }, ['c:bill:on'])}
              otherDate={{ optionLabel: words.dueOtherOption, fieldLabel: words.dueOtherField }}
              unknownLabel={words.dueUnknown}
              error={errors.get('c:bill:on')}
            />
          )}
          <StatusChoice
            id="c:bill:permitted"
            legend={words.permittedLegend}
            options={PERMITTED_ORDER.map((value) => ({ value, label: permittedWords[value] }))}
            value={billDraft.permitted}
            onChange={(value) => {
              const permitted = pick<PermittedMethod>(PERMITTED_ORDER, value)
              if (permitted !== null)
                updateBill({ permitted, assigned: 'unassigned' }, ['c:bill:permitted', 'c:bill:assigned'])
            }}
            error={errors.get('c:bill:permitted')}
          />
          {billDraft.permitted === 'either' ? (
            <StatusChoice
              id="c:bill:assigned"
              legend={words.assignedLegend}
              hint={words.assignedHint}
              options={ASSIGNED_ORDER.map((value) => ({ value, label: assignedWords[value] }))}
              value={billDraft.assigned}
              onChange={(value) => {
                const assigned = pick(ASSIGNED_ORDER, value)
                if (assigned !== null) updateBill({ assigned }, ['c:bill:assigned'])
              }}
              error={errors.get('c:bill:assigned')}
            />
          ) : null}
        </section>
        <output className={styles.summary}>{summary}</output>
        <div className={styles.actions}>
          <button type="button" className={controls.primary} onClick={onSaveBill}>
            {words.saveBill}
          </button>
          <button type="button" className={controls.plain} onClick={() => navigate('start')}>
            {words.backToStart}
          </button>
        </div>
      </>
    )
  }

  if (mode === 'help' && bill !== null) {
    const links = linksFor('help', view)
    return (
      <>
        <section className={styles.section} aria-labelledby="card-bill-about">
          <h2 id="card-bill-about" className={styles.sectionHeading}>
            {words.sectionBill}
          </h2>
          <BillLines bill={bill} plan={plan} />
          <p>{bill.kind === 'currentCardMinimum' ? view.help.notOriginalLine : view.help.notCurrentLine}</p>
        </section>
        <section className={styles.section} aria-labelledby="card-bill-help">
          <h2 id="card-bill-help" className={styles.sectionHeading}>
            {view.help.heading}
          </h2>
          {view.help.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {links.map((link) => (
            <ExternalLink key={link.id} link={link} variant="plain" />
          ))}
        </section>
        <div className={styles.actions}>
          <button type="button" className={controls.plain} onClick={onChangeAnswers}>
            {words.changeAnswers}
          </button>
        </div>
        <SourceIndex links={view.sourceIndex} />
        <div className={styles.actions}>
          <button type="button" className={controls.plain} onClick={() => navigate('start')}>
            {words.backToStart}
          </button>
        </div>
      </>
    )
  }

  if (mode === 'other' && bill !== null) {
    return (
      <>
        <section className={styles.section} aria-labelledby="card-bill-about">
          <h2 id="card-bill-about" className={styles.sectionHeading}>
            {words.sectionBill}
          </h2>
          <BillLines bill={bill} plan={plan} />
        </section>
        <section className={styles.section} aria-labelledby="card-bill-other">
          <h2 id="card-bill-other" className={styles.sectionHeading}>
            {view.otherBill.heading}
          </h2>
          <p>{view.otherBill.intro}</p>
          <ol className={styles.questions}>
            {view.otherBill.questions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ol>
        </section>
        <div className={styles.actions}>
          <button type="button" className={controls.plain} onClick={onChangeAnswers}>
            {words.changeAnswers}
          </button>
          <button type="button" className={controls.plain} onClick={() => navigate('start')}>
            {words.backToStart}
          </button>
        </div>
      </>
    )
  }

  // Request mode
  const req = session.hardshipRequest
  const branches = hardshipBranchRows(session)
  const payNote = branches.length > 0 ? hardshipPayNote(session) : null
  const hasPicture = toForecastInput(session) !== null
  const savedStatus: HardshipStatus | null = req?.status ?? null
  const showFoodHelp = savedStatus === 'refused' || savedStatus === 'noAnswer'
  const extraLegends = distinctNames(draft.terms.extras.map(() => words.extraLegend))
  const requestLinks = linksFor('request', view)
  const { reasons } = view
  const reasonOptions = [
    { value: 'none', label: words.reasonNone },
    ...reasons.map((reason) => ({ value: reason.id, label: reason.text })),
  ]

  return (
    <>
      {view.intro.map((line) => (
        <p key={line}>{line}</p>
      ))}

      <section className={styles.section} aria-labelledby="card-bill-about">
        <h2 id="card-bill-about" className={styles.sectionHeading}>
          {words.sectionBill}
        </h2>
        {bill === null ? null : <BillLines bill={bill} plan={plan} />}
        <p>{words.lockedLine}</p>
        {confirmRemove ? (
          <div className={styles.confirm}>
            <p>{words.removeAsk}</p>
            <div className={styles.actions}>
              <button type="button" className={controls.plain} onClick={onRemoveYes}>
                {words.removeYes}
              </button>
              <button
                id={REMOVE_KEEP_ID}
                type="button"
                className={controls.plain}
                onClick={() => {
                  setConfirmRemove(false)
                  pendingFocus.current = REMOVE_BUTTON_ID
                }}
              >
                {words.removeKeep}
              </button>
            </div>
          </div>
        ) : (
          <button
            id={REMOVE_BUTTON_ID}
            type="button"
            className={controls.plain}
            onClick={() => {
              setConfirmRemove(true)
              pendingFocus.current = REMOVE_KEEP_ID
            }}
          >
            {words.removeRequest}
          </button>
        )}
      </section>

      <section className={styles.section} aria-labelledby="card-bill-not-relief">
        <h2 id="card-bill-not-relief" className={styles.sectionHeading}>
          {notReliefHeading}
        </h2>
        {notReliefLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p>{debtOwedNote}</p>
        <p>{unknownTermsLine}</p>
      </section>

      <section className={styles.section} aria-labelledby="card-bill-ask">
        <h2 id="card-bill-ask" className={styles.sectionHeading}>
          {words.sectionAsk}
        </h2>
        <MoneyField
          id="proposed"
          label={words.proposedLabel}
          hint={words.proposedHint}
          value={draft.terms.proposed}
          allowUnknown
          onChange={(proposed) => updateTerms({ proposed }, ['proposed'])}
          error={errors.get('proposed')}
        />
        <TextArea
          id="wording"
          label={words.wordingLabel}
          hint={words.wordingHint}
          value={wording.text}
          maxLength={hardshipWordingMaxLength}
          maxLines={hardshipWordingMaxLines}
          onChange={(text) => updateWording({ ...wording, text })}
        />
        <StatusChoice
          id="reason"
          legend={words.reasonLegend}
          hint={words.reasonHint}
          options={reasonOptions}
          value={wording.reasonId ?? 'none'}
          onChange={(value) => updateWording({ ...wording, reasonId: value === 'none' ? null : value })}
        />
        <h3 className={styles.subHeading}>{words.questionsHeading}</h3>
        <ol className={styles.questions}>
          {view.questions.map((question) => (
            <li key={question.id}>{question.text}</li>
          ))}
        </ol>
      </section>

      <section className={styles.section} aria-labelledby="card-bill-answer">
        <h2 id="card-bill-answer" className={styles.sectionHeading}>
          {words.sectionAnswer}
        </h2>
        <StatusChoice
          id="status"
          legend={words.statusLegend}
          options={hardshipStatusOrder.map((value) => ({
            value,
            label: `${hardshipTag(value)} ${hardshipStatusMeanings[value]}`,
          }))}
          value={draft.terms.status}
          onChange={onChangeStatus}
          error={errors.get('status')}
        />
        <CheckList
          id="unknownTerms"
          legend={words.unknownLegend}
          hint={words.unknownHint}
          options={hardshipQuestionIds.map((id) => ({ value: id, label: hardshipTopicWords[id] }))}
          values={draft.terms.unknownTerms}
          onChange={(unknownTerms) => updateTerms({ unknownTerms })}
        />
        {draft.terms.status === 'confirmedEffective' ? (
          <>
            <h3 className={styles.subHeading}>{words.confirmedHeading}</h3>
            <MoneyField
              id="confirmed:payment"
              label={words.confirmedPaymentLabel}
              value={draft.terms.confirmedPayment}
              allowUnknown={false}
              onChange={(confirmedPayment) => updateTerms({ confirmedPayment }, ['confirmed:payment'])}
              error={errors.get('confirmed:payment')}
            />
            <DayInput
              id="confirmed:from"
              label={words.confirmedFromLabel}
              plan={plan}
              value={draft.terms.confirmedFrom}
              onChange={(confirmedFrom) => updateTerms({ confirmedFrom }, ['confirmed:from', 'confirmed:through'])}
              otherFieldLabel={words.confirmedFromDateField}
              error={errors.get('confirmed:from')}
            />
            <DayInput
              id="confirmed:through"
              label={words.confirmedThroughLabel}
              plan={plan}
              value={draft.terms.confirmedThrough}
              onChange={(confirmedThrough) => updateTerms({ confirmedThrough }, ['confirmed:through'])}
              otherFieldLabel={words.confirmedThroughDateField}
              unknownLabel={words.throughUnknown}
              noPlanHint={words.unknownNoPlanHint}
              error={errors.get('confirmed:through')}
            />
            <DayInput
              id="confirmed:on"
              label={words.confirmedOnLabel}
              plan={plan}
              value={draft.terms.confirmedOn}
              onChange={(confirmedOn) => updateTerms({ confirmedOn }, ['confirmed:on'])}
              otherFieldLabel={words.confirmedOnDateField}
              unknownLabel={words.onUnknown}
              noPlanHint={words.unknownNoPlanHint}
              error={errors.get('confirmed:on')}
            />
          </>
        ) : null}

        <h3 className={styles.subHeading}>{words.extrasHeading}</h3>
        <p>{words.extrasHint}</p>
        {draft.terms.extras.map((extra, index) => (
          <fieldset key={extra.key} className={styles.extraGroup}>
            <legend className={styles.extraLegend}>{extraLegends[index] ?? words.extraLegend}</legend>
            <MoneyField
              id={`extra:${extra.key}:amount`}
              label={words.extraAmountLabel}
              value={extra.amount}
              allowUnknown
              onChange={(amount) => onChangeExtra(extra.key, { amount }, [`extra:${extra.key}:amount`])}
              error={errors.get(`extra:${extra.key}:amount`)}
            />
            <DayInput
              id={`extra:${extra.key}:on`}
              label={words.extraDayLabel}
              plan={plan}
              value={extra.on}
              onChange={(on) => onChangeExtra(extra.key, { on }, [`extra:${extra.key}:on`])}
              otherFieldLabel={words.extraDateField}
              unknownLabel={words.onUnknown}
              noPlanHint={words.unknownNoPlanHint}
              error={errors.get(`extra:${extra.key}:on`)}
            />
            <button type="button" className={controls.plain} onClick={() => onRemoveExtra(extra.key)}>
              {words.extraRemove}
            </button>
          </fieldset>
        ))}
        {draft.terms.extras.length < MAX_REPORTED_EXTRAS ? (
          <button id={EXTRA_ADD_ID} type="button" className={controls.plain} onClick={onAddExtra}>
            {words.extraAdd}
          </button>
        ) : null}
      </section>

      <section className={styles.section} aria-labelledby="card-bill-effect">
        <h2 id="card-bill-effect" className={styles.sectionHeading}>
          {words.effectHeading}
        </h2>
        <p>{words.effectNote}</p>
        {branches.length === 0 ? (
          <>
            <p>{words.effectEmpty}</p>
            <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
              {words.enterButton}
            </button>
          </>
        ) : (
          <>
            {branches.map((branch) => (
              <div key={branch.heading} className={styles.branch}>
                <strong className={styles.branchHeading}>{branch.heading}</strong>
                <p className={styles.branchLine}>
                  {`${branch.endLabel}: `}
                  <ProjectedAmount money={branch.end} />
                </p>
                <p className={styles.branchLine}>{`First short day: ${branch.firstShort}`}</p>
                {branch.zeroBuffer ? <p className={styles.branchLine}>{zeroBufferLine}</p> : null}
              </div>
            ))}
            {payNote === null ? null : (
              <p>
                {payNote.screen}{' '}
                <button
                  type="button"
                  className={controls.plain}
                  onClick={() => navigate('enter', { editCost: PAY_NAMED })}
                >
                  {CHANGE_PAY_BUTTON}
                </button>
              </p>
            )}
          </>
        )}
      </section>

      <output className={styles.summary}>{summary}</output>
      <output className={styles.status}>{statusMessage}</output>
      <div className={styles.actions}>
        <button type="button" className={controls.primary} onClick={() => onSaveTerms(true)}>
          {words.printButton}
        </button>
        <button type="button" className={controls.plain} onClick={() => onSaveTerms(false)}>
          {words.saveTerms}
        </button>
        {hasPicture ? (
          <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
            {words.pictureButton}
          </button>
        ) : null}
      </div>

      {showFoodHelp ? (
        <section className={styles.section} aria-labelledby="card-bill-food-help">
          <p id="card-bill-food-help">{words.foodHelpLine}</p>
          <button type="button" className={controls.plain} onClick={() => navigate('routes')}>
            {words.foodHelpButton}
          </button>
        </section>
      ) : null}

      <section className={styles.section} aria-labelledby="card-bill-official">
        <p id="card-bill-official">{words.officialLine}</p>
        {requestLinks.map((link) => (
          <ExternalLink key={link.id} link={link} variant="plain" />
        ))}
      </section>
      <SourceIndex links={view.sourceIndex} />

      <div className={styles.actions}>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          {words.backToStart}
        </button>
      </div>
    </>
  )
}

export function CardBill(): ReactElement {
  const navigate = useNavigate()
  const [view] = useState(() => hardshipTemplate(todayLocal()))

  if (view === null) {
    return (
      <>
        <ScreenHeading>{words.screenTitle}</ScreenHeading>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          {words.backToStart}
        </button>
      </>
    )
  }

  if ('notice' in view) {
    return (
      <>
        <ScreenHeading>{words.screenTitle}</ScreenHeading>
        <p>{view.head.checkedLine}</p>
        <p className={styles.warning}>{view.notice}</p>
        <SourceIndex links={view.sourceIndex} />
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          {words.backToStart}
        </button>
      </>
    )
  }

  return (
    <>
      <ScreenHeading>{words.screenTitle}</ScreenHeading>
      <p>{view.head.checkedLine}</p>
      {view.warning === null ? null : <p className={styles.warning}>{view.warning}</p>}
      <ReadyCardBill view={view} />
    </>
  )
}
