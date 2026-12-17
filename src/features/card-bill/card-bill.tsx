// src/features/card-bill/card-bill.tsx
// Third-build Credit Card Payments / Hardship chapter (frames 23-hardship, 24-call, 25-pending).
// Preserves all domain hardship states (drafted, asked, noAnswer, refused, confirmedEffective),
// keeps original minimum until issuer confirms, and removes all retired family-split UI.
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
} from '../../content/index'
import {
  assignedWords,
  CHANGE_PAY_BUTTON,
  costKindWords,
  dateWithYear,
  dayLabel,
  forecast,
  formatAmount,
  formatMoney,
  hardshipQuestionIds,
  hardshipStatusMeanings,
  hardshipStatusOrder,
  hardshipTag,
  hardshipTopicWords,
  issuerWords,
  MAX_REPORTED_EXTRAS,
  parseMoney,
  permittedWords,
  toForecastInput,
  type AssignedPocket,
  type CostKind,
  type DatedCost,
  type ForecastInput,
  type ForecastResult,
  type HardshipStatus,
  type PermittedMethod,
  type PlanWindow,
} from '../../domain'
import { hardshipBranchRows, hardshipPayNote, type HardshipWording } from '../../sheets/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread, type SpreadChapter } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import { CheckList } from '../../design/primitives/check-list'
import controls from '../../design/primitives/controls.module.css'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import { distinctNames } from '../../design/primitives/distinct-names'
import { ExternalLink } from '../../design/primitives/external-link'
import type { DayDraft } from '../../design/primitives/field-values'
import { focusField } from '../../design/primitives/focus-field'
import { MoneyField } from '../../design/primitives/money-field'
import { ProjectedAmount } from '../../design/primitives/projected-amount'
import { SourceIndex } from '../../design/primitives/source-index'
import { StatusChoice } from '../../design/primitives/status-choice'
import { TextArea } from '../../design/primitives/text-area'
import { PAY_NAMED, useCardBill, useMemory } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { PERMITTED_ORDER } from '../../design/primitives/forms/cost-draft'
import { errorSummary, type FieldError } from '../../design/primitives/forms/field-errors'
import { dollarsOf, shortDate } from '../../domain/spending-plan'
import {
  nextExtraKey,
  submitBill,
  submitTerms,
  toCardBillDraft,
  type BillDraft,
  type CardBillDraft,
  type TermsDraft,
} from './card-bill-form'
import { billOf, linksFor, modeOf } from './card-bill-state'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'

type ReadyView = Extract<HardshipView, { reasons: unknown }>
type StepView = 'prepare' | 'script' | 'pending'

const ISSUER_ORDER: ('original' | 'other' | 'unknown')[] = ['original', 'other', 'unknown']
const ASSIGNED_ORDER: AssignedPocket[] = ['cash', 'card', 'unassigned']
const CALL_CHECKS = [
  'How much will I pay? When does it start and end?',
  'Will fees or interest change? When do I have to pay the rest?',
  'Can I still use my card? How will this show up on my credit report?',
  'Can you send me the agreement in writing?',
] as const
const CHAPTERS: Record<StepView, SpreadChapter> = {
  prepare: { topic: 'hardship', label: 'Credit card payments', head: 'A lower', accent: 'payment.' },
  script: { topic: 'hardship', label: 'Credit card payments', head: 'What', accent: 'to say.' },
  pending: { topic: 'hardship', label: 'Credit card payments', head: 'After', accent: 'your call.' },
}
const COMPARE_CHAPTER: SpreadChapter = {
  topic: 'hardship',
  label: 'Credit card payments',
  head: 'What if I',
  accent: 'paid less?',
}

function summarizeCompare(res: ForecastResult): { covered: number; headline: string; sub: string } {
  if (res.endBalance.kind === 'unavailable') {
    return {
      covered: 0,
      headline: 'Check balances',
      sub: `Through ${shortDate(res.window.end)}`,
    }
  }
  const covered =
    res.firstShortDay === null ? res.days.length : res.days.filter((entry) => entry.day < res.firstShortDay!.day).length
  const headline = `${covered} ${covered === 1 ? 'day' : 'days'} covered`
  const endText = formatMoney(res.endBalance, () => '').figure
  return {
    covered,
    headline,
    sub: `${endText} on ${shortDate(res.window.end)}`,
  }
}

const pick = <T extends string>(order: readonly T[], value: string): T | null =>
  order.find((entry) => entry === value) ?? null

const fmtDate = (plan: PlanWindow | null, date: string): string =>
  plan !== null ? dayLabel(plan, date) : dateWithYear(date)

function dueLineOf(bill: DatedCost, plan: PlanWindow | null): string {
  const s = bill.schedule
  if (s.kind === 'once') return s.on.kind === 'known' ? fmtDate(plan, s.on.date) : 'No date yet'
  if (s.kind === 'daily') {
    const end = s.last.kind === 'planEnd' ? 'plan end' : fmtDate(plan, s.last.date)
    return `Every day from ${fmtDate(plan, s.first)} through ${end}`
  }
  const end = s.last === undefined ? '' : ` through ${fmtDate(plan, s.last)}`
  return `Every ${s.kind === 'weekly' ? 'week' : 'month'} from ${fmtDate(plan, s.first)}${end}`
}

function scriptFor(offerText: string): { quote: string; label: string } {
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

function CallChecklist(props: { checked: readonly boolean[]; onToggle: (index: number) => void }): ReactElement {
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

function ReadyCardBill(props: { view: ReadyView }): ReactElement {
  const { view } = props
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const { subject } = useMemory()
  const cardBill = useCardBill()
  const bill = billOf(session, subject.costId)
  const baseMode = modeOf(session, bill)
  const req = session.hardshipRequest
  const { plan } = session

  const [step, setStep] = useState<StepView>(() => (req !== null && req.status !== 'drafted' ? 'pending' : 'prepare'))
  const [offerText, setOfferText] = useState(() =>
    req !== null && req.proposed.kind === 'known'
      ? req.proposed.cents % 100 === 0
        ? String(req.proposed.cents / 100)
        : (req.proposed.cents / 100).toFixed(2)
      : '',
  )
  const [offerError, setOfferError] = useState('')
  const [checks, setChecks] = useState([false, false, false, false])
  const [showReplyEditor, setShowReplyEditor] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [billFoldOpen, setBillFoldOpen] = useState(false)
  const [draft, setDraft] = useState<CardBillDraft>(() => {
    const held = cardBill.readDraft()
    return held !== null && held.session === session ? held.draft : toCardBillDraft(session, bill)
  })
  const [wording, setWording] = useState<HardshipWording>(
    () => cardBill.readWording() ?? { text: view.defaultWording, reasonId: null },
  )
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [summary, setSummary] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    if (pendingFocus.current === null) return
    const target = pendingFocus.current
    pendingFocus.current = null
    focusField(target)
  })

  const updateDraft = (next: CardBillDraft, clear: string[] = []): void => {
    setDraft(next)
    cardBill.writeDraft({ draft: next, session })
    setStatusMessage('')
    if (clear.length > 0) {
      const copy = new Map(errors)
      for (const f of clear) copy.delete(f)
      setErrors(copy)
      if (copy.size === 0) setSummary('')
    }
  }
  const updateBill = (patch: Partial<BillDraft>, clear: string[] = []): void =>
    updateDraft({ ...draft, bill: { ...draft.bill, ...patch } }, clear)
  const updateTerms = (patch: Partial<TermsDraft>, clear: string[] = []): void =>
    updateDraft({ ...draft, terms: { ...draft.terms, ...patch } }, clear)
  const updateWording = (next: HardshipWording): void => {
    setWording(next)
    setStatusMessage('')
    if (next.text === view.defaultWording && next.reasonId === null) cardBill.dropWording()
    else cardBill.writeWording(next)
  }
  const fail = (list: FieldError[]): void => {
    setErrors(new Map(list.map((e) => [e.field, e.message])))
    setSummary(errorSummary(list.length))
    setStatusMessage('')
    if (list[0] !== undefined) pendingFocus.current = list[0].field
  }
  const goStep = (next: StepView): void => {
    setStep(next)
    if (typeof document !== 'undefined') document.documentElement.scrollTop = 0
  }
  const toggleCheck = (idx: number): void => setChecks((p) => p.map((v, i) => (i === idx ? !v : v)))

  const ensureRequest = (markAsked: boolean): boolean => {
    if (req !== null) {
      const res = submitTerms(
        {
          ...draft.terms,
          proposed: offerText.trim() === '' ? draft.terms.proposed : { text: offerText.trim(), choice: 'typed' },
          status: markAsked && req.status === 'drafted' ? 'asked' : draft.terms.status,
        },
        session,
      )
      if (!res.ok) return false
      let latest = session
      for (const cmd of res.commands) {
        const a = dispatch(cmd)
        if (!a.ok) return false
        latest = a.session
      }
      const next = toCardBillDraft(latest, billOf(latest, subject.costId))
      setDraft(next)
      cardBill.writeDraft({ draft: next, session: latest })
      return true
    }
    if (bill !== null && bill.kind === 'currentCardMinimum' && bill.issuer === 'original') {
      const p = offerText.trim() === '' ? null : parseMoney(offerText.trim())
      const added = dispatch({
        type: 'addHardshipRequest',
        costId: bill.id,
        terms: {
          proposed: p?.ok ? p.amount : { kind: 'notEntered' },
          unknownTerms: [...hardshipQuestionIds],
          reportedExtras: [],
          confirmed: null,
        },
      })
      if (!added.ok) return false
      const asked = markAsked ? dispatch({ type: 'setHardshipStatus', status: 'asked' }) : added
      const latest = asked.ok ? asked.session : added.session
      const next = toCardBillDraft(latest, billOf(latest, subject.costId))
      setDraft(next)
      cardBill.writeDraft({ draft: next, session: latest })
      return true
    }
    return false
  }

  const onShowScript = (): void => {
    const t = offerText.trim()
    if (t !== '') {
      const p = parseMoney(t)
      if (!p.ok) {
        setOfferError('Enter a dollar amount like 10 or 0, or leave this blank.')
        return
      }
      updateTerms({ proposed: { text: t, choice: 'typed' } }, ['proposed'])
    }
    setOfferError('')
    goStep('script')
  }

  const onSaveBill = (): void => {
    const res = submitBill(draft.bill, session)
    if (!res.ok) return fail(res.errors)
    for (const cmd of res.commands) if (!dispatch(cmd).ok) return
    setErrors(new Map())
    setSummary('')
    setStatusMessage(words.savedLine)
    navigate('card-bill', { costId: res.costId })
  }

  const onSaveTerms = (andPrint: boolean): void => {
    if (req === null) {
      if (andPrint) navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })
      return
    }
    const res = submitTerms(draft.terms, session)
    if (!res.ok) return fail(res.errors)
    let latest = session
    for (const cmd of res.commands) {
      const a = dispatch(cmd)
      if (!a.ok) return
      latest = a.session
    }
    setErrors(new Map())
    setSummary('')
    const next = toCardBillDraft(latest, billOf(latest, subject.costId))
    setDraft(next)
    cardBill.writeDraft({ draft: next, session: latest })
    if (andPrint) navigate('sheet', { sheet: { kind: 'hardshipRequest', ref: null } })
    else {
      setStatusMessage(words.savedLine)
      setShowReplyEditor(false)
    }
  }

  const onPrintSheet = (): void => {
    if (req !== null) onSaveTerms(true)
    else if (ensureRequest(false)) navigate('sheet', { sheet: { kind: 'hardshipRequest', ref: null } })
    else navigate('sheet', { sheet: { kind: 'blankWeekSheet', ref: null } })
  }

  const onRemoveYes = (): void => {
    const applied = dispatch({ type: 'removeHardshipRequest' })
    if (!applied.ok) return
    cardBill.dropWording()
    setWording({ text: view.defaultWording, reasonId: null })
    setConfirmRemove(false)
    const next = toCardBillDraft(applied.session, billOf(applied.session, subject.costId))
    setDraft(next)
    cardBill.writeDraft({ draft: next, session: applied.session })
    setBillFoldOpen(true)
    pendingFocus.current = 'c:bill:kind'
    goStep('prepare')
  }

  const branches = hardshipBranchRows(session)
  const payNote = branches.length > 0 ? hardshipPayNote(session) : null
  const baseInput = toForecastInput(session)
  const hasPicture = baseInput !== null
  const canCompare =
    baseInput !== null &&
    bill !== null &&
    bill.kind === 'currentCardMinimum' &&
    bill.issuer === 'original' &&
    bill.amount.kind === 'known' &&
    bill.amount.cents > 0
  const billCents = canCompare && bill.amount.kind === 'known' ? bill.amount.cents : null
  const parsedOffer = offerText.trim() === '' ? null : parseMoney(offerText.trim())
  const trialCents =
    billCents !== null &&
    parsedOffer?.ok &&
    parsedOffer.amount.kind === 'known' &&
    parsedOffer.amount.cents >= 0 &&
    parsedOffer.amount.cents < billCents
      ? parsedOffer.amount.cents
      : null
  const originalForecast = canCompare ? forecast(baseInput) : null
  const trialForecast =
    canCompare && trialCents !== null
      ? forecast({
          ...baseInput,
          costs: baseInput.costs.map((cost) =>
            cost.id === bill.id ? { ...cost, amount: { kind: 'known', cents: trialCents } } : cost,
          ),
          confirmedTerms: baseInput.confirmedTerms.filter((term) => term.costId !== bill.id),
        } satisfies ForecastInput)
      : null
  const origSummary = originalForecast === null ? null : summarizeCompare(originalForecast)
  const trialSummary = trialForecast === null ? null : summarizeCompare(trialForecast)
  const dueShort =
    bill !== null && bill.schedule.kind === 'once' && bill.schedule.on.kind === 'known'
      ? shortDate(bill.schedule.on.date)
      : null
  const currentStatus: HardshipStatus = req?.status ?? 'asked'
  const dotClass =
    currentStatus === 'confirmedEffective'
      ? `${styles.dot} ${styles.dotDone}`
      : currentStatus === 'refused'
        ? `${styles.dot} ${styles.dotWarn}`
        : styles.dot
  const statusText =
    currentStatus === 'asked' || currentStatus === 'drafted'
      ? 'Waiting for a decision'
      : `${hardshipTag(currentStatus)} — ${hardshipStatusMeanings[currentStatus]}`
  const script = scriptFor(offerText)
  const requestLinks = linksFor('request', view)
  const helpLinks = linksFor('help', view)
  const extraLegends = distinctNames(draft.terms.extras.map(() => words.extraLegend))
  const { reasons } = view
  const reasonOptions = [
    { value: 'none', label: words.reasonNone },
    ...reasons.map((r) => ({ value: r.id, label: r.text })),
  ]
  const activeChapter = step === 'prepare' && canCompare ? COMPARE_CHAPTER : CHAPTERS[step]

  return (
    <GuideSpread scene={step === 'pending' ? 'night' : 'call'} layout="sceneLeft" chapter={activeChapter}>
      <div className={spread.subBar}>
        <button
          type="button"
          className={spread.backLink}
          onClick={() => (step === 'script' ? goStep('prepare') : navigate('start'))}
        >
          <GuideIcon name="prev" size={16} />
          <span>{step === 'script' ? 'Card payments' : 'All topics'}</span>
        </button>
      </div>

      {view.warning === null ? null : <p className={spread.warning}>{view.warning}</p>}

      {baseMode === 'help' && bill !== null ? (
        <section className={spread.goldSlip} aria-labelledby="non-issuer-heading">
          <h2 id="non-issuer-heading" className={spread.slipHead}>
            {view.help.heading}
          </h2>
          <p>{bill.kind === 'currentCardMinimum' ? view.help.notOriginalLine : view.help.notCurrentLine}</p>
          {view.help.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {helpLinks.map((link) => (
            <div key={link.id}>
              <ExternalLink link={link} variant="plain" />
            </div>
          ))}
          <button
            type="button"
            className={controls.plain}
            onClick={() => {
              setBillFoldOpen(true)
              pendingFocus.current = 'c:bill:kind'
            }}
          >
            {words.changeAnswers}
          </button>
        </section>
      ) : null}

      {baseMode === 'other' && bill !== null ? (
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
          <button
            type="button"
            className={controls.plain}
            onClick={() => {
              setBillFoldOpen(true)
              pendingFocus.current = 'c:bill:kind'
            }}
          >
            {words.changeAnswers}
          </button>
        </section>
      ) : null}

      {step === 'prepare' && baseMode !== 'help' && baseMode !== 'other' ? (
        <>
          <p className={styles.introLede}>
            If you can’t pay the minimum, contact your credit card company. Ask whether they can lower it for a while or
            pause payments.
          </p>
          <div className={styles.releaseLinkRow}>
            <button type="button" className={spread.linkBtn} onClick={() => navigate('card-guide')}>
              <span>Is this for my release card?</span>
              <GuideIcon name="next" size={16} />
            </button>
          </div>
          <details className={styles.tightFold}>
            <summary>
              <span>What is a payment pause?</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
              <p>{notReliefLines[0]}</p>
              <p>{debtOwedNote}</p>
              <p>{unknownTermsLine}</p>
            </div>
          </details>
          {requestLinks.map((link) => (
            <div key={link.id} className={styles.extLinkRow}>
              <ExternalLink link={link} text="What to do if you can’t pay the minimum" variant="plain" />
            </div>
          ))}
          <section className={`${spread.serratedCard} ${styles.prepCard}`} aria-labelledby="prepare-call-heading">
            <h2 id="prepare-call-heading" className={styles.prepHead}>
              {canCompare ? 'Compare payments' : 'Prepare my call'}
            </h2>
            <label htmlFor="hardship-offer" className={styles.offerLabel}>
              {canCompare ? 'What can you pay?' : 'What can you pay? (optional)'}
            </label>
            <div className={styles.moneyRow}>
              <span className={styles.dollar} aria-hidden="true">
                $
              </span>
              <input
                id="hardship-offer"
                type="text"
                inputMode="decimal"
                className={styles.moneyInput}
                placeholder={canCompare ? '0.00' : 'Optional'}
                value={offerText}
                onChange={(e) => {
                  setOfferText(e.target.value)
                  setOfferError('')
                }}
              />
            </div>
            {offerError === '' ? null : <p className={styles.summary}>{offerError}</p>}
            <p className={styles.pauseLine}>
              <span>Can’t pay this time?</span>
              <button
                type="button"
                className={styles.inlineAction}
                onClick={() => {
                  setOfferText('0')
                  setOfferError('')
                }}
              >
                Try $0 for a pause
              </button>
            </p>
            {canCompare && billCents !== null && originalForecast !== null && origSummary !== null ? (
              <div className={styles.compareBlock}>
                <input
                  id="hardship-range"
                  type="range"
                  className={styles.rangeSlider}
                  min={0}
                  max={billCents}
                  step={100}
                  value={trialCents ?? billCents}
                  aria-label="Try a lower payment"
                  aria-valuetext={
                    trialCents !== null ? dollarsOf(trialCents) : `Current minimum ${dollarsOf(billCents)}`
                  }
                  onChange={(e) => {
                    const nextCents = Number(e.target.value)
                    setOfferText(nextCents % 100 === 0 ? String(nextCents / 100) : (nextCents / 100).toFixed(2))
                    setOfferError('')
                  }}
                />
                <div className={styles.rangeScale}>
                  <span>$0</span>
                  <span>{dollarsOf(billCents)} now</span>
                </div>
                <div className={styles.compareGrid}>
                  <div className={styles.compareCell}>
                    <span className={styles.compareLabel}>Current plan</span>
                    <strong className={styles.compareBig}>{origSummary.headline}</strong>
                    <span className={styles.compareSub}>{origSummary.sub}</span>
                  </div>
                  <div className={`${styles.compareCell} ${styles.compareCellGold}`} aria-live="polite">
                    <span className={styles.compareLabel}>If approved</span>
                    {trialSummary !== null ? (
                      <>
                        <strong className={styles.compareBig}>{trialSummary.headline}</strong>
                        <span className={styles.compareSub}>{trialSummary.sub}</span>
                      </>
                    ) : (
                      <span className={styles.compareEmpty}>Try a lower amount.</span>
                    )}
                  </div>
                </div>
                <div className={styles.tracks} aria-hidden="true">
                  {Array.from({ length: Math.min(36, Math.max(1, originalForecast.days.length)) }, (_, index) => {
                    const total = originalForecast.days.length
                    const bars = Math.min(36, Math.max(1, total))
                    const d = Math.ceil(((index + 1) * total) / bars)
                    const cls =
                      d <= origSummary.covered
                        ? `${styles.trackSeg} ${styles.trackCovered}`
                        : trialSummary !== null && d <= trialSummary.covered
                          ? `${styles.trackSeg} ${styles.trackNew}`
                          : styles.trackSeg
                    return <span key={index} className={cls} />
                  })}
                </div>
                <p className={styles.trialNote} aria-live="polite">
                  {trialCents !== null && trialForecast !== null
                    ? `If approved, you’d keep ${dollarsOf(billCents - trialCents)} more${dueShort === null ? '' : ` on ${dueShort}`}.${originalForecast.firstShortDay !== null && trialForecast.firstShortDay !== null && originalForecast.firstShortDay.date === trialForecast.firstShortDay.date ? ` You’d still run short on ${shortDate(originalForecast.firstShortDay.date)}.` : ''}`
                    : ''}
                </p>
              </div>
            ) : null}
            <p className={styles.dueHint}>
              {billCents !== null
                ? `Your plan still includes ${dollarsOf(billCents)}. `
                : 'The original minimum stays due until the company agrees. '}
              You still owe the remaining balance.
            </p>
            <button type="button" className={`${spread.primary} ${styles.fullBtn}`} onClick={onShowScript}>
              <span>Show me what to say</span>
              <GuideIcon name="next" size={18} />
            </button>
            <p className={styles.prepFoot}>This only prepares a script. You make the call.</p>
          </section>

          {req === null ? null : (
            <p>
              <button type="button" className={spread.linkBtn} onClick={() => goStep('pending')}>
                <span>Check or record their reply</span>
                <GuideIcon name="next" size={16} />
              </button>
            </p>
          )}
        </>
      ) : null}

      {step === 'script' ? (
        <>
          <p className={styles.scriptLede}>
            Call the number on your credit card or use the company’s secure messages. Here’s one way to ask.
          </p>
          <blockquote className={styles.scriptQuote}>{script.quote}</blockquote>
          <div className={styles.scriptActions}>
            <button type="button" className={spread.linkBtn} onClick={() => goStep('prepare')}>
              Edit amount
            </button>
            <button type="button" className={styles.minorAction} onClick={onPrintSheet}>
              <GuideIcon name="print" size={16} />
              <span>Print call sheet</span>
            </button>
          </div>
          <p className={styles.callNotice}>
            {bill !== null && bill.amount.kind === 'known' ? (
              <>
                Your <strong>{formatAmount(bill.amount)}</strong> payment is still due
                {bill.schedule.kind === 'once' && bill.schedule.on.kind === 'known'
                  ? ` on ${fmtDate(plan, bill.schedule.on.date)}`
                  : ''}
                . Change your plan only after the company confirms the amount and date.
              </>
            ) : (
              'Your original payment stays due. Change your plan only after the company confirms the amount and date.'
            )}
          </p>
          <section className={styles.hangupCard} aria-labelledby="hangup-heading">
            <h2 id="hangup-heading" className={spread.slipHead}>
              Before hanging up
            </h2>
            <CallChecklist checked={checks} onToggle={toggleCheck} />
          </section>
          <div className={styles.linkRow}>
            <button
              type="button"
              className={spread.primary}
              onClick={() => {
                ensureRequest(true)
                goStep('pending')
              }}
            >
              <span>I asked — track their reply</span>
              <GuideIcon name="next" size={18} />
            </button>
          </div>
          <details className={spread.fold}>
            <summary>
              <span>Edit wording, reason, and full issuer questions</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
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
                onChange={(v) => updateWording({ ...wording, reasonId: v === 'none' ? null : v })}
              />
              <h3 className={styles.subHeading}>{words.questionsHeading}</h3>
              <ol>
                {view.questions.map((q) => (
                  <li key={q.id}>{q.text}</li>
                ))}
              </ol>
            </div>
          </details>
        </>
      ) : null}

      {step === 'pending' ? (
        <>
          <h2 className={styles.pendingHead}>What’s still due</h2>
          <p className={styles.pendingLede}>
            {currentStatus === 'confirmedEffective'
              ? 'Confirmed terms apply only within their dates. Your original statement still shows what was first due.'
              : 'Waiting for a decision. Your original minimum is still due.'}
          </p>
          <div className={styles.summaryTable}>
            <div className={styles.summaryRow}>
              <span>
                {bill === null
                  ? 'Check the minimum and due date on your statement.'
                  : `${bill.label} · Due ${dueLineOf(bill, plan)}`}
              </span>
              {bill === null ? null : <span className={styles.summaryVal}>{formatAmount(bill.amount)}</span>}
            </div>
            <div className={styles.summaryRow}>
              <span>Your request</span>
              <span className={styles.summaryVal}>{script.label}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.statusLine}>
                <span className={dotClass} aria-hidden="true" />
                <span>{statusText}</span>
              </span>
            </div>
          </div>
          <div className={styles.pendingActions}>
            <button
              type="button"
              className={spread.primary}
              onClick={() => setShowReplyEditor((o) => !o)}
              aria-expanded={showReplyEditor}
            >
              <span>Record their reply</span>
              <GuideIcon name="next" size={18} />
            </button>
            {hasPicture ? (
              <button type="button" className={spread.linkBtn} onClick={() => navigate('picture')}>
                Review my plan
              </button>
            ) : (
              <button
                type="button"
                className={spread.linkBtn}
                aria-label="Back to all topics"
                onClick={() => navigate('start')}
              >
                All topics
              </button>
            )}
            <button type="button" className={styles.minorAction} onClick={onPrintSheet}>
              <GuideIcon name="print" size={16} />
              <span>Print call notes</span>
            </button>
          </div>

          {showReplyEditor ? (
            <section className={`${spread.card} ${styles.section}`} aria-labelledby="reply-editor-heading">
              <h3 id="reply-editor-heading" className={styles.subHeading}>
                {words.sectionAnswer}
              </h3>
              <p className={spread.muted}>{`${notReliefHeading}. ${debtOwedNote}`}</p>
              <MoneyField
                id="proposed"
                label={words.proposedLabel}
                value={draft.terms.proposed}
                allowUnknown
                onChange={(proposed) => updateTerms({ proposed }, ['proposed'])}
                error={errors.get('proposed')}
              />
              <StatusChoice
                id="status"
                legend={words.statusLegend}
                options={hardshipStatusOrder.map((v) => ({
                  value: v,
                  label: `${hardshipTag(v)} ${hardshipStatusMeanings[v]}`,
                }))}
                value={draft.terms.status}
                onChange={(v) => {
                  const st = pick(hardshipStatusOrder, v)
                  if (st === null) return
                  const saved = toCardBillDraft(session, bill).terms
                  updateTerms(
                    {
                      status: st,
                      confirmedPayment: saved.confirmedPayment,
                      confirmedFrom: saved.confirmedFrom,
                      confirmedThrough: saved.confirmedThrough,
                      confirmedOn: saved.confirmedOn,
                    },
                    ['status', 'confirmed:payment', 'confirmed:from', 'confirmed:through', 'confirmed:on'],
                  )
                }}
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
                  <h4 className={styles.subHeading}>{words.confirmedHeading}</h4>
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
                    onChange={(confirmedFrom) =>
                      updateTerms({ confirmedFrom }, ['confirmed:from', 'confirmed:through'])
                    }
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
              <h4 className={styles.subHeading}>{words.extrasHeading}</h4>
              <p className={spread.muted}>{words.extrasHint}</p>
              {draft.terms.extras.map((extra, index) => (
                <fieldset key={extra.key} className={styles.extraGroup}>
                  <legend>{extraLegends[index] ?? words.extraLegend}</legend>
                  <MoneyField
                    id={`extra:${extra.key}:amount`}
                    label={words.extraAmountLabel}
                    value={extra.amount}
                    allowUnknown
                    onChange={(amount) =>
                      updateTerms(
                        { extras: draft.terms.extras.map((i) => (i.key === extra.key ? { ...i, amount } : i)) },
                        [`extra:${extra.key}:amount`],
                      )
                    }
                    error={errors.get(`extra:${extra.key}:amount`)}
                  />
                  <DayInput
                    id={`extra:${extra.key}:on`}
                    label={words.extraDayLabel}
                    plan={plan}
                    value={extra.on}
                    onChange={(on) =>
                      updateTerms({ extras: draft.terms.extras.map((i) => (i.key === extra.key ? { ...i, on } : i)) }, [
                        `extra:${extra.key}:on`,
                      ])
                    }
                    otherFieldLabel={words.extraDateField}
                    unknownLabel={words.onUnknown}
                    noPlanHint={words.unknownNoPlanHint}
                    error={errors.get(`extra:${extra.key}:on`)}
                  />
                  <button
                    type="button"
                    className={controls.plain}
                    onClick={() => updateTerms({ extras: draft.terms.extras.filter((i) => i.key !== extra.key) })}
                  >
                    {words.extraRemove}
                  </button>
                </fieldset>
              ))}
              {draft.terms.extras.length < MAX_REPORTED_EXTRAS ? (
                <button
                  type="button"
                  className={controls.plain}
                  onClick={() =>
                    updateTerms({
                      extras: [
                        ...draft.terms.extras,
                        {
                          key: nextExtraKey(draft.terms.extras),
                          amount: { text: '', choice: 'typed' },
                          on: plan === null ? { kind: 'other', date: '' } : { kind: 'none' },
                        },
                      ],
                    })
                  }
                >
                  {words.extraAdd}
                </button>
              ) : null}
              {branches.length === 0 ? null : (
                <section aria-labelledby="card-bill-effect" className={styles.section}>
                  <h4 id="card-bill-effect" className={styles.subHeading}>
                    {words.effectHeading}
                  </h4>
                  {branches.map((branch) => (
                    <div key={branch.heading} className={styles.branch}>
                      <strong>{branch.heading}</strong>
                      <p>
                        {`${branch.endLabel}: `}
                        <ProjectedAmount money={branch.end} />
                      </p>
                      <p>{`First short day: ${branch.firstShort}`}</p>
                      {branch.zeroBuffer ? <p>{zeroBufferLine}</p> : null}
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
                </section>
              )}
              <output className={styles.summary}>{summary}</output>
              <div className={styles.linkRow}>
                <button type="button" className={spread.primary} onClick={() => onSaveTerms(false)}>
                  {words.saveTerms}
                </button>
                {hasPicture ? (
                  <button type="button" className={spread.outline} onClick={() => navigate('picture')}>
                    {words.pictureButton}
                  </button>
                ) : null}
              </div>
            </section>
          ) : null}
          <output className={styles.status}>{statusMessage}</output>

          <section className={styles.confirmSection} aria-labelledby="confirm-heading">
            <h3 id="confirm-heading" className={styles.confirmHead}>
              What to confirm
            </h3>
            <CallChecklist checked={checks} onToggle={toggleCheck} />
          </section>
          <details className={spread.fold}>
            <summary>
              <span>Review the call script</span>
              <GuideIcon name="caret" size={18} />
            </summary>
            <div className={spread.foldBody}>
              <blockquote className={styles.scriptQuote}>{script.quote}</blockquote>
            </div>
          </details>
          {currentStatus !== 'confirmedEffective' ? (
            <div className={styles.linkRow}>
              <button
                type="button"
                className={spread.linkBtn}
                onClick={() => {
                  if (req !== null) {
                    const res = dispatch({ type: 'setHardshipStatus', status: 'drafted' })
                    if (res.ok) {
                      const next = toCardBillDraft(res.session, billOf(res.session, subject.costId))
                      setDraft(next)
                      cardBill.writeDraft({ draft: next, session: res.session })
                    }
                  }
                  setShowReplyEditor(false)
                  goStep('script')
                }}
              >
                Clear reply and return to script
              </button>
            </div>
          ) : null}
          {currentStatus === 'refused' || currentStatus === 'noAnswer' ? (
            <p className={spread.note}>
              {words.foodHelpLine}{' '}
              <button type="button" className={styles.inlineAction} onClick={() => navigate('routes')}>
                {words.foodHelpButton}
              </button>
            </p>
          ) : null}
        </>
      ) : null}

      {step !== 'script' ? (
        <details className={spread.fold} open={billFoldOpen} onToggle={(e) => setBillFoldOpen(e.currentTarget.open)}>
          <summary>
            <span>Check bill details or another kind of bill</span>
            <GuideIcon name="caret" size={18} />
          </summary>
          <div className={spread.foldBody}>
            {bill === null ? null : (
              <ul className={styles.billLines}>
                <li>{bill.label}</li>
                <li>{`${bill.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther}: ${formatAmount(bill.amount)}`}</li>
                <li>{`Due: ${dueLineOf(bill, plan)}`}</li>
                <li>{`Can be paid by: ${permittedWords[bill.permitted]} · Paid from: ${assignedWords[bill.assigned]}`}</li>
                {bill.kind === 'currentCardMinimum' && bill.issuer !== 'notApplicable' ? (
                  <li>{`Bill from: ${issuerWords[bill.issuer]}`}</li>
                ) : null}
              </ul>
            )}
            {req === null ? (
              <>
                <StatusChoice
                  id="c:bill:kind"
                  legend={words.kindLegend}
                  hint={words.kindHint}
                  options={words.kindOptions.map((v) => ({ value: v, label: costKindWords[v] }))}
                  value={draft.bill.kind}
                  onChange={(v) => {
                    const k = pick<CostKind>(words.kindOptions, v)
                    if (k !== null)
                      updateBill({ kind: k, issuer: k === 'currentCardMinimum' ? draft.bill.issuer : null }, [
                        'c:bill:kind',
                        'c:bill:issuer',
                      ])
                  }}
                  error={errors.get('c:bill:kind')}
                />
                {draft.bill.kind === 'currentCardMinimum' ? (
                  <StatusChoice
                    id="c:bill:issuer"
                    legend={words.issuerLegend}
                    options={ISSUER_ORDER.map((v) => ({ value: v, label: issuerWords[v] }))}
                    value={draft.bill.issuer}
                    onChange={(v) => {
                      const iss = pick(ISSUER_ORDER, v)
                      if (iss !== null) updateBill({ issuer: iss }, ['c:bill:issuer'])
                    }}
                    error={errors.get('c:bill:issuer')}
                  />
                ) : null}
                <MoneyField
                  id="c:bill:amount"
                  label={draft.bill.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther}
                  value={draft.bill.amount}
                  allowUnknown
                  onChange={(amount) => updateBill({ amount }, ['c:bill:amount'])}
                  error={errors.get('c:bill:amount')}
                />
                <DayInput
                  id="c:bill:on"
                  label={plan === null ? words.dueNoPlanLabel : words.dueLabel}
                  plan={plan}
                  value={draft.bill.due}
                  onChange={(due) => updateBill({ due }, ['c:bill:on'])}
                  otherFieldLabel={words.dueOtherField}
                  unknownLabel={words.dueUnknown}
                  noPlanHint={words.dueNoPlanHint}
                  error={errors.get('c:bill:on')}
                />
                <StatusChoice
                  id="c:bill:permitted"
                  legend={words.permittedLegend}
                  options={PERMITTED_ORDER.map((v) => ({ value: v, label: permittedWords[v] }))}
                  value={draft.bill.permitted}
                  onChange={(v) => {
                    const p = pick<PermittedMethod>(PERMITTED_ORDER, v)
                    if (p !== null)
                      updateBill({ permitted: p, assigned: 'unassigned' }, ['c:bill:permitted', 'c:bill:assigned'])
                  }}
                  error={errors.get('c:bill:permitted')}
                />
                {draft.bill.permitted === 'either' ? (
                  <StatusChoice
                    id="c:bill:assigned"
                    legend={words.assignedLegend}
                    hint={words.assignedHint}
                    options={ASSIGNED_ORDER.map((v) => ({ value: v, label: assignedWords[v] }))}
                    value={draft.bill.assigned}
                    onChange={(v) => {
                      const a = pick(ASSIGNED_ORDER, v)
                      if (a !== null) updateBill({ assigned: a }, ['c:bill:assigned'])
                    }}
                    error={errors.get('c:bill:assigned')}
                  />
                ) : null}
                <output className={styles.summary}>{summary}</output>
                <button type="button" className={controls.primary} onClick={onSaveBill}>
                  {words.saveBill}
                </button>
              </>
            ) : (
              <>
                <p>{words.lockedLine}</p>
                {confirmRemove ? (
                  <div className={styles.linkRow}>
                    <p>{words.removeAsk}</p>
                    <button type="button" className={controls.plain} onClick={onRemoveYes}>
                      {words.removeYes}
                    </button>
                    <button
                      type="button"
                      id="card-bill-keep-request"
                      className={controls.plain}
                      onClick={() => {
                        setConfirmRemove(false)
                        pendingFocus.current = 'card-bill-remove-request'
                      }}
                    >
                      {words.removeKeep}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    id="card-bill-remove-request"
                    className={controls.plain}
                    onClick={() => {
                      setConfirmRemove(true)
                      pendingFocus.current = 'card-bill-keep-request'
                    }}
                  >
                    {words.removeRequest}
                  </button>
                )}
              </>
            )}
          </div>
        </details>
      ) : null}

      <SourceIndex links={view.sourceIndex} />
      <p className={spread.muted}>{view.head.checkedLine}</p>
    </GuideSpread>
  )
}

export function CardBill(): ReactElement {
  const navigate = useNavigate()
  const [view] = useState(() => hardshipTemplate(todayLocal()))
  if (view === null || 'notice' in view) {
    return (
      <GuideSpread scene="call" layout="sceneLeft" chapter={CHAPTERS.prepare}>
        <div className={spread.subBar}>
          <button type="button" className={spread.backLink} onClick={() => navigate('start')}>
            <GuideIcon name="prev" size={16} />
            <span>All topics</span>
          </button>
        </div>
        {view === null ? null : (
          <>
            <p className={spread.muted}>{view.head.checkedLine}</p>
            <p className={spread.warning}>{view.notice}</p>
            <SourceIndex links={view.sourceIndex} />
          </>
        )}
      </GuideSpread>
    )
  }
  return <ReadyCardBill view={view} />
}
