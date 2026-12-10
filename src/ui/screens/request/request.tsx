// src/ui/screens/request/request.tsx
// The Prepare my request screen. The role and the wording are typed words: they live in the request holder in memory
// and never in the session, the history state, the title or a message.
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  timingRequestWords,
  timingTemplate,
  type ReadyTimingTemplate,
  type TimingTemplateView,
} from '../../../packages/content/index'
import {
  addDays,
  CHANGE_PAY_BUTTON,
  dayLabel,
  describeInstallments,
  findTimingRequest,
  formatAmount,
  timingAnswerWords,
  timingStatusWords,
  type CostId,
  type Installment,
  type PlanWindow,
  type TimingStatus,
} from '../../../packages/domain'
import { requestBranches } from '../../../packages/sheets/index'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { focusField } from '../../parts/focus-field'
import { MoneyField } from '../../parts/money-field'
import { StatusChoice } from '../../parts/status-choice'
import { TextArea } from '../../parts/text-area'
import { PAY_NAMED, useMemory, useRequestDraft } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { errorSummary } from '../enter/entry-form'
import {
  MAX_WORDING_LENGTH,
  MAX_WORDING_LINES,
  installmentsOf,
  rejectionMessage,
  removeRequest,
  requestState,
  setShape,
  startingDraft,
  submitRequest,
  termsLocked,
  wordingOf,
  type RequestDraft,
  type RequestShape,
  type TermsDraft,
} from './request-form'
import styles from './request.module.css'
import { helpAttr } from '../../wren/targets'

const ANSWER_ORDER: TimingStatus[] = ['drafted', 'asked', 'agreedInFull', 'agreedInPart', 'refused', 'noAnswer']
const SHAPE_ORDER: RequestShape[] = ['split', 'moveAll']
const ROLE_ID = 'req:role'
const STATUS_ID = 'req:status'
const WORDING_ID = 'req:wording'
const ANSWER_ID = 'req:answer'
const AGREED_PREFIX = 'req:agreed:'

const fill = (template: string, values: Record<string, string>): string =>
  Object.entries(values).reduce((text, [name, value]) => text.replaceAll(`{${name}}`, value), template)

function Section(props: { id: string; heading: string; children: ReactNode }): ReactElement {
  return (
    <section aria-labelledby={`request-${props.id}`} className={styles.section}>
      <h2 id={`request-${props.id}`} className={styles.sectionHeading}>
        {props.heading}
      </h2>
      {props.children}
    </section>
  )
}

function pick<T extends string>(order: T[], value: string): T | null {
  return order.find((entry) => entry === value) ?? null
}

type TermsFieldsProps = {
  prefix: 'req:' | 'req:agreed:'
  terms: TermsDraft
  plan: PlanWindow | null
  original: Installment
  errors: Map<string, string>
  agreed: boolean
  onChange: (terms: TermsDraft, clear: string[]) => void
}

/** The shape, the part paid on the original day and the later day: the same three fields for a proposal and for an agreement. */
function TermsFields(props: TermsFieldsProps): ReactElement {
  const { prefix, terms, plan, original, errors, agreed, onChange } = props
  const field = (name: string): string => `${prefix}${name}`
  const shapeWords = agreed
    ? { split: timingRequestWords.agreedSplit, moveAll: timingRequestWords.agreedMove }
    : { split: timingRequestWords.shapeSplit, moveAll: timingRequestWords.shapeMove }
  return (
    <>
      <StatusChoice
        id={field('shape')}
        legend={agreed ? timingRequestWords.agreedLegend : timingRequestWords.shapeLegend}
        options={SHAPE_ORDER.map((value) => ({ value, label: shapeWords[value] }))}
        value={terms.shape}
        onChange={(value) => {
          const shape = pick(SHAPE_ORDER, value)
          if (shape !== null) onChange(setShape(terms, shape), [field('shape'), field('first'), field('later')])
        }}
        error={errors.get(field('shape'))}
      />
      {terms.shape === 'split' ? (
        <MoneyField
          id={field('first')}
          label={agreed ? timingRequestWords.agreedFirstLabel : timingRequestWords.firstLabel}
          hint={agreed ? undefined : timingRequestWords.firstHint}
          value={terms.first}
          allowUnknown={false}
          onChange={(first) => onChange({ ...terms, first }, [field('first')])}
          error={errors.get(field('first'))}
        />
      ) : null}
      {terms.shape === null ? null : (
        <DayPicker
          id={field('later')}
          label={
            agreed
              ? terms.shape === 'split'
                ? timingRequestWords.agreedLaterSplitLabel
                : timingRequestWords.agreedLaterMoveLabel
              : terms.shape === 'split'
                ? timingRequestWords.laterSplitLabel
                : timingRequestWords.laterMoveLabel
          }
          plan={plan}
          from={addDays(original.on, 1)}
          value={terms.later}
          onChange={(later) => onChange({ ...terms, later }, [field('later')])}
          otherDate={{
            optionLabel: timingRequestWords.otherOption,
            fieldLabel: agreed ? timingRequestWords.agreedOtherField : timingRequestWords.otherField,
          }}
          error={errors.get(field('later'))}
        />
      )}
    </>
  )
}

function Refusal(props: { label: string; rejection: Parameters<typeof rejectionMessage>[0] }): ReactElement {
  const navigate = useNavigate()
  return (
    <>
      <ScreenHeading>Prepare my request</ScreenHeading>
      <p>
        <strong>{props.label}</strong>
      </p>
      <p>{rejectionMessage(props.rejection)}</p>
      <button type="button" className={controls.primary} onClick={() => navigate('enter')}>
        {timingRequestWords.changeMoney}
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
        {timingRequestWords.back}
      </button>
    </>
  )
}

function Closed(props: { view: TimingTemplateView | null }): ReactElement {
  const navigate = useNavigate()
  const { view } = props
  return (
    <>
      <ScreenHeading>Prepare my request</ScreenHeading>
      {view === null ? null : <p>{view.head.checkedLine}</p>}
      {view !== null && 'notice' in view ? <p>{view.notice}</p> : null}
      <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
        {timingRequestWords.back}
      </button>
    </>
  )
}

type FormProps = { costId: CostId; template: ReadyTimingTemplate }

function RequestForm(props: FormProps): ReactElement {
  const { costId, template } = props
  const navigate = useNavigate()
  const { session, dispatch } = useSession()
  const holder = useRequestDraft()
  const [draft, setDraft] = useState<RequestDraft>(() => startingDraft(session, costId, holder.read(costId)))
  const [errors, setErrors] = useState<Map<string, string>>(new Map())
  const [summary, setSummary] = useState('')
  const [status, setStatus] = useState('')
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const target = pendingFocus.current
    if (target === null) return
    pendingFocus.current = null
    focusField(target)
  })

  const state = requestState(session, costId)
  if (state === null || state.kind !== 'form') return <Closed view={null} />
  const { original } = state
  const { plan } = session
  const saved = findTimingRequest(session, costId)
  const locked = termsLocked(draft, session)
  const proposed = locked && saved !== undefined ? saved.proposed : installmentsOf(draft.terms, original)
  const branches = proposed === null ? null : requestBranches(session, costId, proposed)

  const keep = (next: RequestDraft, clear: string[] = []): void => {
    setDraft(next)
    holder.write(costId, { draft: next, session })
    // A change makes the last result (Saved. or Removed.) out of date.
    setStatus('')
    if (clear.length === 0) return
    const left = new Map(errors)
    for (const field of clear) left.delete(field)
    setErrors(left)
    if (left.size === 0) setSummary('')
  }
  const changeTerms = (agreed: boolean) => (terms: TermsDraft, clear: string[]) => {
    keep(agreed ? { ...draft, agreed: terms } : { ...draft, terms }, clear)
  }

  const fail = (list: { field: string; message: string }[]): void => {
    setErrors(new Map(list.map((error) => [error.field, error.message])))
    setSummary(errorSummary(list.length))
    setStatus('')
    const first = list[0]
    if (first !== undefined) pendingFocus.current = first.field
  }

  const send = (mode: 'print' | 'save'): void => {
    const built = submitRequest(draft, session, mode)
    if (!built.ok) {
      fail(built.errors)
      return
    }
    let latest = session
    for (const command of built.commands) {
      const result = dispatch(command)
      if (!result.ok) {
        setStatus(timingRequestWords.notSaved)
        return
      }
      latest = result.session
    }
    setErrors(new Map())
    setSummary('')
    holder.write(costId, { draft, session: latest })
    if (mode === 'print') {
      navigate('sheet', { sheet: { kind: 'timingRequest', ref: costId } })
      return
    }
    setStatus(timingRequestWords.saved)
  }

  const remove = (): void => {
    const built = removeRequest(session, costId)
    if (!built.ok) {
      setStatus(timingRequestWords.notSaved)
      return
    }
    let latest = session
    for (const command of built.commands) {
      const result = dispatch(command)
      if (!result.ok) {
        setStatus(timingRequestWords.notSaved)
        return
      }
      latest = result.session
    }
    // The choices of the removed request leave the screen with it: the form starts again as it does for a cost with none. The
    // person's own words are theirs and the removed request never held them, so they stay.
    const next = { ...startingDraft(latest, costId, null), wording: draft.wording }
    setDraft(next)
    holder.write(costId, { draft: next, session: latest })
    setErrors(new Map())
    setSummary('')
    setStatus(timingRequestWords.removed)
    // Focus goes to the message, which brings it into view where the person pressed.
    pendingFocus.current = STATUS_ID
  }

  const wordingText = wordingOf(draft, original, proposed, template.wording)
  const askingParts = proposed === null || plan === null ? null : describeInstallments(proposed, plan)
  const statusTag = saved === undefined ? null : `[${timingStatusWords[saved.status]}]`
  const originalLine = fill(timingRequestWords.originalLine, {
    amount: formatAmount({ kind: 'known', cents: original.cents }),
    day: plan === null ? original.on : dayLabel(plan, original.on),
  })

  return (
    <>
      <ScreenHeading>Prepare my request</ScreenHeading>
      {template.warning === null ? null : <p className={styles.warning}>{template.warning}</p>}
      <p>{timingRequestWords.intro}</p>

      <Section id="payment" heading={timingRequestWords.paymentHeading}>
        <p>{originalLine}</p>
      </Section>

      <Section id="asking" heading={timingRequestWords.askingHeading}>
        <StatusChoice
          id={ROLE_ID}
          legend={timingRequestWords.roleLegend}
          hint={timingRequestWords.roleHint}
          options={template.roles.map((role) => ({ value: role.id, label: role.label }))}
          value={draft.role}
          onChange={(value) => {
            const role = template.roles.find((candidate) => candidate.id === value)
            if (role !== undefined) keep({ ...draft, role: role.id }, [ROLE_ID])
          }}
          error={errors.get(ROLE_ID)}
        />
        {locked ? null : (
          <TermsFields
            prefix="req:"
            terms={draft.terms}
            plan={plan}
            original={original}
            errors={errors}
            agreed={false}
            onChange={changeTerms(false)}
          />
        )}
        {askingParts === null ? null : (
          <>
            <p>{fill(timingRequestWords.askingLine, { parts: askingParts })}</p>
            {locked ? <p>{timingRequestWords.agreedTerms}</p> : null}
          </>
        )}
      </Section>

      {branches === null ? null : (
        <Section id="changes" heading={timingRequestWords.changesHeading}>
          <div className={styles.branch}>
            <strong className={styles.branchLabel}>{timingRequestWords.ifNothing}</strong>
            <p>{branches.original}</p>
          </div>
          <div className={styles.branch}>
            <strong className={styles.branchLabel}>{timingRequestWords.ifAgreed}</strong>
            <p>{branches.proposed}</p>
          </div>
          {branches.zeroLine === null ? null : <p>{branches.zeroLine}</p>}
          {branches.payNote === null ? null : (
            <p>
              {branches.payNote.screen}{' '}
              <button
                type="button"
                className={controls.plain}
                onClick={() => navigate('enter', { editCost: PAY_NAMED })}
              >
                {CHANGE_PAY_BUTTON}
              </button>
            </p>
          )}
        </Section>
      )}

      <Section id="words" heading={timingRequestWords.wordingHeading}>
        <p>{template.head.checkedLine}</p>
        <p>{template.sourceNote}</p>
        <TextArea
          id={WORDING_ID}
          label={timingRequestWords.wordingLabel}
          hint={timingRequestWords.wordingHint}
          value={wordingText}
          maxLength={MAX_WORDING_LENGTH}
          maxLines={MAX_WORDING_LINES}
          onChange={(text) => keep({ ...draft, wording: { edited: true, text } }, [WORDING_ID])}
          error={errors.get(WORDING_ID)}
        />
        {draft.wording.edited ? (
          <>
            <p>{timingRequestWords.wordingEdited}</p>
            <button
              type="button"
              className={controls.plain}
              onClick={() => {
                keep({ ...draft, wording: { edited: false, text: '' } }, [WORDING_ID])
                pendingFocus.current = WORDING_ID
              }}
            >
              {timingRequestWords.wordingReset}
            </button>
          </>
        ) : null}
      </Section>

      <button type="button" className={controls.primary} onClick={() => send('print')} {...helpAttr('request-print')}>
        {timingRequestWords.print}
      </button>

      <Section id="answer" heading={timingRequestWords.answerHeading}>
        {statusTag === null ? null : <p>{fill(timingRequestWords.statusLine, { tag: statusTag })}</p>}
        <StatusChoice
          id={ANSWER_ID}
          legend={timingRequestWords.answerLegend}
          hint={timingRequestWords.answerHint}
          options={ANSWER_ORDER.map((value) => ({ value, label: timingAnswerWords[value] }))}
          value={draft.answer}
          onChange={(value) => {
            const answer = pick(ANSWER_ORDER, value)
            if (answer === null) return
            const agreedFields = [...errors.keys()].filter((field) => field.startsWith(AGREED_PREFIX))
            keep({ ...draft, answer }, [ANSWER_ID, ...agreedFields])
          }}
          error={errors.get(ANSWER_ID)}
        />
        {draft.answer === 'agreedInPart' ? (
          <TermsFields
            prefix="req:agreed:"
            terms={draft.agreed}
            plan={plan}
            original={original}
            errors={errors}
            agreed
            onChange={changeTerms(true)}
          />
        ) : null}
        {draft.answer === 'refused' || draft.answer === 'noAnswer' ? (
          <>
            <h3 className={styles.subheading}>
              {draft.answer === 'refused' ? timingRequestWords.refusedHeading : timingRequestWords.noAnswerHeading}
            </h3>
            <p>{timingRequestWords.keptLine}</p>
            <button type="button" className={controls.plain} onClick={() => navigate('routes')}>
              {timingRequestWords.food}
            </button>
          </>
        ) : null}
      </Section>

      <output id={STATUS_ID} tabIndex={-1} className={styles.status}>
        {summary === '' ? status : summary}
      </output>
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => send('save')}>
        {timingRequestWords.save}
      </button>
      {saved === undefined ? null : (
        <>
          <p>{timingRequestWords.removeLine}</p>
          <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={remove}>
            {timingRequestWords.remove}
          </button>
        </>
      )}
      <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('picture')}>
        {timingRequestWords.back}
      </button>
    </>
  )
}

export function RequestScreen(): ReactElement {
  const memory = useMemory()
  // The cost held when the screen opens. Every navigation opens the screen again with the cost held then.
  const [costId] = useState(() => memory.subject.costId)
  const { session } = useSession()
  const [view] = useState(() => timingTemplate(todayLocal()))
  if (costId === null) return <Closed view={null} />
  if (view === null || !('roles' in view)) return <Closed view={view} />
  const state = requestState(session, costId)
  if (state === null) return <Closed view={null} />
  if (state.kind === 'refused') return <Refusal label={state.cost.label} rejection={state.rejection} />
  return <RequestForm costId={costId} template={view} />
}
