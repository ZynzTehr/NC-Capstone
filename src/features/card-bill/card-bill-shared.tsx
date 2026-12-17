// src/features/card-bill/card-bill-shared.tsx
// Shared helpers, script generator, DayInput, and CallChecklist for the Card Bill chapter.
import type { ReactElement } from 'react'
import type { HardshipView } from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import controls from '../../design/primitives/controls.module.css'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import type { DayDraft } from '../../design/primitives/field-values'
import { dateWithYear, dayLabel, formatAmount, parseMoney, type DatedCost, type PlanWindow } from '../../domain'
import { linksFor } from './card-bill-state'
import * as words from './card-bill-words'

export const CHAPTERS: Record<StepView, { topic: 'hardship'; label: string; head: string; accent: string }> = {
  prepare: { topic: 'hardship', label: 'Credit card payments', head: 'A lower', accent: 'payment.' },
  script: { topic: 'hardship', label: 'Credit card payments', head: 'What', accent: 'to say.' },
  pending: { topic: 'hardship', label: 'Credit card payments', head: 'After', accent: 'your call.' },
}
export const COMPARE_CHAPTER = {
  topic: 'hardship',
  label: 'Credit card payments',
  head: 'What if I',
  accent: 'paid less?',
} as const

export function initialOfferText(proposed: DatedCost['amount'] | undefined): string {
  if (proposed?.kind !== 'known') return ''
  return proposed.cents % 100 === 0 ? String(proposed.cents / 100) : (proposed.cents / 100).toFixed(2)
}

export type ReadyView = Extract<HardshipView, { reasons: unknown }>
export type StepView = 'prepare' | 'script' | 'pending'

const CALL_CHECKS = [
  'How much will I pay? When does it start and end?',
  'Will fees or interest change? When do I have to pay the rest?',
  'Can I still use my card? How will this show up on my credit report?',
  'Can you send me the agreement in writing?',
] as const

export const pick = <T extends string>(order: readonly T[], value: string): T | null =>
  order.find((entry) => entry === value) ?? null

export const fmtDate = (plan: PlanWindow | null, date: string): string =>
  plan !== null ? dayLabel(plan, date) : dateWithYear(date)

export function dueLineOf(bill: DatedCost, plan: PlanWindow | null): string {
  const s = bill.schedule
  if (s.kind === 'once') return s.on.kind === 'known' ? fmtDate(plan, s.on.date) : 'No date yet'
  if (s.kind === 'daily') {
    const end = s.last.kind === 'planEnd' ? 'plan end' : fmtDate(plan, s.last.date)
    return `Every day from ${fmtDate(plan, s.first)} through ${end}`
  }
  const end = s.last === undefined ? '' : ` through ${fmtDate(plan, s.last)}`
  return `Every ${s.kind === 'weekly' ? 'week' : 'month'} from ${fmtDate(plan, s.first)}${end}`
}

export function scriptFor(offerText: string): { quote: string; label: string } {
  const t = offerText.trim()
  const p = t === '' ? null : parseMoney(t)
  if (p?.ok && p.amount.kind === 'known') {
    if (p.amount.cents === 0) {
      return {
        label: 'Payment pause',
        quote:
          'I’m having trouble paying my credit card minimum. I can’t make a payment this time. Could I get a temporary payment pause? When would that start, and how long would it last?',
      }
    }
    const amt = formatAmount(p.amount)
    return {
      label: `${amt} temporary payment`,
      quote: `I’m having trouble paying my credit card minimum. I could pay ${amt} this time. Could you temporarily lower my minimum payment? When would that start, and how long would it last?`,
    }
  }
  return {
    label: 'Lower minimum or pause',
    quote:
      'I’m having trouble paying my credit card minimum. Could you temporarily lower my payment or pause it for a while? When would that start, and how long would it last?',
  }
}

export function DayInput(props: {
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
    return (
      <DateField
        id={id}
        label={label}
        hint={noPlanHint}
        value={value.kind === 'day' || value.kind === 'other' ? value.date : ''}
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

export function CallChecklist(props: { checked: readonly boolean[]; onToggle: (index: number) => void }): ReactElement {
  return (
    <div>
      {CALL_CHECKS.map((text, index) => {
        const on = props.checked[index] === true
        return (
          <label key={text} className={spread.checkRow}>
            <input type="checkbox" className={spread.srCheck} checked={on} onChange={() => props.onToggle(index)} />
            <span className={on ? `${spread.checkBox} ${spread.checkBoxOn}` : spread.checkBox} aria-hidden="true">
              {on ? <GuideIcon name="check" size={14} /> : null}
            </span>
            <span>{text}</span>
          </label>
        )
      })}
    </div>
  )
}

export function NonIssuerNotice(props: {
  view: ReadyView
  bill: DatedCost
  onChangeAnswers: () => void
}): ReactElement {
  const { view, bill, onChangeAnswers } = props
  return (
    <section className={spread.goldSlip} aria-labelledby="non-issuer-heading">
      <h2 id="non-issuer-heading" className={spread.slipHead}>
        {view.help.heading}
      </h2>
      <p>{bill.kind === 'currentCardMinimum' ? view.help.notOriginalLine : view.help.notCurrentLine}</p>
      {view.help.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {linksFor('help', view).map((link) => (
        <div key={link.id}>
          <ExternalLink link={link} variant="plain" />
        </div>
      ))}
      <button type="button" className={controls.plain} onClick={onChangeAnswers}>
        {words.changeAnswers}
      </button>
    </section>
  )
}

export function OtherBillNotice(props: { view: ReadyView; onChangeAnswers: () => void }): ReactElement {
  const { view, onChangeAnswers } = props
  return (
    <section className={spread.goldSlip} aria-labelledby="other-bill-heading">
      <h2 id="other-bill-heading" className={spread.slipHead}>
        {view.otherBill.heading}
      </h2>
      <p>{view.otherBill.intro}</p>
      <ol>
        {view.otherBill.questions.map((q) => (
          <li key={q}>{q}</li>
        ))}
      </ol>
      <button type="button" className={controls.plain} onClick={onChangeAnswers}>
        {words.changeAnswers}
      </button>
    </section>
  )
}
