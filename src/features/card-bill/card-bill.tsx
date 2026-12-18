// src/features/card-bill/card-bill.tsx
// Credit Card Payments / Hardship chapter orchestrator (Prepare, Script, Pending steps).
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { useCardBill, useMemory } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { hardshipTemplate } from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import { focusField } from '../../design/primitives/focus-field'
import { errorSummary, type FieldError } from '../../design/primitives/forms/field-errors'
import { SourceIndex } from '../../design/primitives/source-index'
import { hardshipQuestionIds, parseMoney, toForecastInput } from '../../domain'
import type { HardshipWording } from '../../sheets/index'
import { BillDetailsFold } from './bill-details-fold'
import {
  submitBill,
  submitTerms,
  toCardBillDraft,
  type BillDraft,
  type CardBillDraft,
  type TermsDraft,
} from './card-bill-form'
import {
  CHAPTERS,
  COMPARE_CHAPTER,
  initialOfferText,
  NonIssuerNotice,
  OtherBillNotice,
  scriptFor,
  type ReadyView,
  type StepView,
} from './card-bill-shared'
import { billOf, linksFor, modeOf } from './card-bill-state'
import * as words from './card-bill-words'
import { PendingStep } from './pending-step'
import { PrepareStep } from './prepare-step'
import { ScriptStep } from './script-step'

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
  const [offerText, setOfferText] = useState(() => initialOfferText(req?.proposed))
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
  const openBillFold = (): void => {
    setBillFoldOpen(true)
    pendingFocus.current = 'c:bill:kind'
  }
  const promptForBill = (message: string): void => {
    setStatusMessage(message)
    openBillFold()
    goStep('prepare')
  }
  const toggleCheck = (idx: number): void => setChecks((p) => p.map((v, i) => (i === idx ? !v : v)))

  const ensureRequest = (markAsked: boolean): boolean => {
    if (req !== null) {
      const res = submitTerms(
        {
          ...draft.terms,
          proposed: { text: offerText.trim(), choice: 'typed' },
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
    if (t !== '' && !parseMoney(t).ok) {
      setOfferError('Enter a dollar amount like 10 or 0, or leave this blank.')
      return
    }
    updateTerms({ proposed: { text: t, choice: 'typed' } }, ['proposed'])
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
    if (req === null) return promptForBill('Add your credit card bill details below before keeping answers.')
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
    setOfferText(initialOfferText(latest.hardshipRequest?.proposed))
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
    else promptForBill('Add your credit card bill details below before printing a call sheet.')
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

  const baseInput = toForecastInput(session)
  const canCompare =
    baseInput !== null &&
    bill !== null &&
    bill.kind === 'currentCardMinimum' &&
    bill.issuer === 'original' &&
    bill.amount.kind === 'known' &&
    bill.amount.cents > 0
  const script = scriptFor(offerText)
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
        <NonIssuerNotice view={view} bill={bill} onChangeAnswers={openBillFold} />
      ) : null}

      {baseMode === 'other' && bill !== null ? <OtherBillNotice view={view} onChangeAnswers={openBillFold} /> : null}

      {step === 'prepare' && baseMode !== 'help' && baseMode !== 'other' ? (
        <PrepareStep
          bill={bill}
          baseInput={baseInput}
          canCompare={canCompare}
          hasRequest={req !== null}
          offerText={offerText}
          offerError={offerError}
          requestLinks={linksFor('request', view)}
          onChangeOffer={(text) => {
            setOfferText(text)
            setOfferError('')
          }}
          onShowScript={onShowScript}
          onGoPending={() => goStep('pending')}
          onNavigate={navigate}
        />
      ) : null}

      {step === 'script' ? (
        <ScriptStep
          view={view}
          bill={bill}
          plan={plan}
          scriptQuote={script.quote}
          checks={checks}
          wording={wording}
          onEditAmount={() => goStep('prepare')}
          onPrintSheet={onPrintSheet}
          onToggleCheck={toggleCheck}
          onAsked={() => {
            if (ensureRequest(true)) goStep('pending')
            else promptForBill('Add your credit card bill details below before tracking a reply.')
          }}
          onUpdateWording={updateWording}
        />
      ) : null}

      {step === 'pending' ? (
        <PendingStep
          session={session}
          bill={bill}
          plan={plan}
          currentStatus={req?.status ?? 'asked'}
          scriptLabel={script.label}
          scriptQuote={script.quote}
          checks={checks}
          showReplyEditor={showReplyEditor}
          terms={draft.terms}
          errors={errors}
          summary={summary}
          statusMessage={statusMessage}
          hasPicture={baseInput !== null}
          onToggleReplyEditor={() => setShowReplyEditor((o) => !o)}
          onPrintSheet={onPrintSheet}
          onUpdateTerms={updateTerms}
          onSaveTerms={() => onSaveTerms(false)}
          onToggleCheck={toggleCheck}
          onClearReplyToScript={() => {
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
          onNavigate={navigate}
        />
      ) : null}

      {step !== 'pending' && statusMessage !== '' ? <output className={spread.note}>{statusMessage}</output> : null}

      {step !== 'script' ? (
        <BillDetailsFold
          open={billFoldOpen}
          bill={bill}
          billDraft={draft.bill}
          plan={plan}
          hasRequest={req !== null}
          confirmRemove={confirmRemove}
          errors={errors}
          summary={summary}
          onToggleOpen={setBillFoldOpen}
          onUpdateBill={updateBill}
          onSaveBill={onSaveBill}
          onStartRemove={() => {
            setConfirmRemove(true)
            pendingFocus.current = 'card-bill-keep-request'
          }}
          onCancelRemove={() => {
            setConfirmRemove(false)
            pendingFocus.current = 'card-bill-remove-request'
          }}
          onConfirmRemove={onRemoveYes}
        />
      ) : null}

      <SourceIndex links={view.sourceIndex} />
      <p className={spread.muted}>{view.head.checkedLine}</p>
    </GuideSpread>
  )
}

export function CardBill(): ReactElement {
  const navigate = useNavigate()
  const [view] = useState(() => hardshipTemplate(todayLocal()))
  if (view !== null && !('notice' in view)) return <ReadyCardBill view={view} />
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
