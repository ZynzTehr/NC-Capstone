// src/ui/screens/guided/guided.tsx
// The guided start: a few optional questions before the money picture, one group to a screen. It builds an Enter draft and
// creates the session through Enter's own commands. Nothing typed here reaches a URL, a history state, storage or a request.
import { useEffect, useRef, useState, type ReactElement } from 'react'
import {
  cardAccessWords,
  payMethodWords,
  planLengthHint,
  planLengthUnsureLabel,
  planLengthUnsureNote,
  planLengthWords,
  type CardAccess,
  type PlanWindow,
} from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { focusField } from '../../parts/focus-field'
import { MoneyField } from '../../parts/money-field'
import { OptionBox } from '../../parts/option-box'
import { StatusChoice } from '../../parts/status-choice'
import { holdGuided } from '../../shell/guided-slot'
import { useEntryDraft, useGuidedDraft } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useSession } from '../../shell/session-store'
import { useBack, useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { METHOD_ORDER } from '../enter/pay-section'
import { pick } from '../enter/costs-section'
import { errorSummary } from '../enter/entry-form'
import { CostFields } from './cost-fields'
import {
  emptyAnswers,
  EVERYDAY_ORDER,
  INCOME_ORDER,
  OWED_ORDER,
  finishGuided,
  guidedSummary,
  newCostAnswer,
  newIncomeAnswer,
  nextStep,
  nothingAnswered,
  previousStep,
  progressLine,
  stepErrors,
  STEPS,
  type CostAnswer,
  type EverydayBox,
  type GuidedAnswers,
  type IncomeAnswer,
  type IncomeBox,
  type OwedBox,
} from './guided-form'
import {
  ADD_CARD_FEE,
  BACK,
  BANK_NOTE,
  CARD_NOTE,
  CHILD_SUPPORT_LINE,
  CHOOSE_ALL,
  COLLECTION_LINE,
  EVERYDAY_BOXES,
  HAVE_BOXES,
  INCOME_BOXES,
  INCOME_LEGEND,
  INCOME_LINE,
  NEXT,
  NOTHING_ANSWERED,
  OWED_BOXES,
  PLAN_LINE,
  READY_LINE,
  REMOVE_FEE,
  SCREEN_HEADING,
  SEE_PICTURE,
  SELECTED,
  SEVERAL_INCOMES,
  SKIP,
  WELCOME_FIRST,
  WELCOME_SECOND,
  needsChangeLine,
} from './guided-words'
import styles from './guided.module.css'

const STEP_HEADING_ID = 'guided-step-heading'
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const UNSURE_NOTE_ID = 'g:length-unsure-note'

type Errors = ReadonlyMap<string, string>
const NO_ERRORS: Errors = new Map()

export function Guided(): ReactElement {
  const navigate = useNavigate()
  const back = useBack()
  const { dispatch } = useSession()
  const holder = useGuidedDraft()
  const entry = useEntryDraft()
  const [today] = useState(todayLocal)
  const [answers, setAnswers] = useState<GuidedAnswers>(() => holder.read()?.answers ?? emptyAnswers())
  const [step, setStep] = useState<number>(() => holder.read()?.step ?? 1)
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const [summary, setSummary] = useState<string[]>([])
  // What a box held when it was unchosen, so choosing it again shows it. It lives only while this screen does.
  const [stash] = useState(() => new Map<string, CostAnswer | IncomeAnswer>())
  // The control to focus once the next render has put it on the page: a step's heading, or the first control in error.
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const target = pendingFocus.current
    if (target === null) return
    pendingFocus.current = null
    focusField(target)
  })

  const plan: PlanWindow = { start: today, lengthDays: answers.length === '21' ? 21 : 14 }
  const stepId = STEPS[step - 1]?.id ?? 'welcome'
  const stepHeading = STEPS[step - 1]?.heading ?? ''

  const keep = (next: GuidedAnswers, at: number = step): void => {
    setAnswers(next)
    holdGuided(holder, { answers: next, step: at })
  }
  const goTo = (to: number): void => {
    setStep(to)
    holdGuided(holder, { answers, step: to })
    pendingFocus.current = STEP_HEADING_ID
  }
  const clear = (fields: string[]): void => {
    if (!fields.some((field) => errors.has(field))) return
    const rest = new Map(errors)
    for (const field of fields) rest.delete(field)
    setErrors(rest)
    if (rest.size === 0) setSummary([])
  }

  const onNext = (): void => {
    const found = stepErrors(answers, stepId)
    if (found.length > 0) {
      setErrors(new Map(found.map((error) => [error.field, error.message])))
      setSummary([errorSummary(found.length)])
      pendingFocus.current = found[0]?.field ?? null
      return
    }
    setErrors(NO_ERRORS)
    setSummary([])
    goTo(nextStep(step))
  }
  const onBack = (): void => {
    if (step === 1) {
      back()
      return
    }
    setErrors(NO_ERRORS)
    setSummary([])
    goTo(previousStep(step))
  }

  const finish = (): void => {
    const result = finishGuided(answers, today)
    if (!result.ok) {
      const first = result.errors[0]
      if (first === undefined) return
      setErrors(new Map(result.errors.map((error) => [error.id, error.message])))
      setSummary([
        needsChangeLine(STEPS.findIndex((entryStep) => entryStep.id === first.step) + 1),
        errorSummary(result.errors.length),
      ])
      const at = STEPS.findIndex((entryStep) => entryStep.id === first.step) + 1
      setStep(at)
      holdGuided(holder, { answers, step: at })
      pendingFocus.current = first.id
      return
    }
    for (const command of result.commands) {
      if (!dispatch(command).ok) {
        setSummary(['This could not be saved. Check the form and try again.'])
        return
      }
    }
    // The session now exists, so Enter is filled from it and an older Enter draft must not override it.
    // The session exists now, so the answers are dropped with the Enter draft: nothing typed stays held in the guided start.
    entry.drop()
    holder.drop()
    navigate('picture')
  }

  // ----- the boxes -----

  const haveBox = (box: keyof GuidedAnswers['have'], checked: boolean): void =>
    keep({ ...answers, have: { ...answers.have, [box]: checked } })

  /** Chooses or unchooses a box of the cost steps. What an unchosen box held is kept until this screen is left. */
  const toggleCost = (group: 'everyday' | 'owed', box: string, checked: boolean): void => {
    const key = `${group}:${box}`
    const rows: Record<string, CostAnswer | null> = answers[group]
    const current = rows[box] ?? null
    if (!checked && current !== null) stash.set(key, current)
    const next = checked ? (stash.get(key) ?? newCostAnswer()) : null
    keep(
      group === 'everyday'
        ? { ...answers, everyday: { ...answers.everyday, [box]: next } }
        : { ...answers, owed: { ...answers.owed, [box]: next } },
    )
  }
  const toggleIncome = (box: IncomeBox, checked: boolean): void => {
    const key = `income:${box}`
    const current = answers.income[box]
    if (!checked && current !== null) stash.set(key, current)
    const held = stash.get(key)
    const next: IncomeAnswer | null = checked
      ? held !== undefined && 'method' in held
        ? held
        : newIncomeAnswer()
      : null
    keep({ ...answers, income: { ...answers.income, [box]: next } })
  }

  const costBox = (
    group: 'everyday' | 'owed',
    box: EverydayBox | OwedBox,
    label: string,
    note?: string,
  ): ReactElement => {
    const rows: Record<string, CostAnswer | null> = answers[group]
    const answer = rows[box] ?? null
    const id = `g:${group}:${box}`
    return (
      <OptionBox
        key={box}
        id={`${id}:box`}
        label={label}
        checked={answer !== null}
        selectedWord={SELECTED}
        onChange={(checked) => toggleCost(group, box, checked)}
      >
        {answer === null ? null : (
          <CostFields
            id={id}
            legend={label}
            answer={answer}
            plan={plan}
            errors={errors}
            creditCard={box === 'creditCard'}
            bank={answers.have.bank}
            onChange={(next, cleared) => {
              keep({ ...answers, [group]: { ...answers[group], [box]: next } })
              clear(cleared)
            }}
          >
            {note === undefined ? null : <p>{note}</p>}
          </CostFields>
        )}
      </OptionBox>
    )
  }

  const incomeBox = (box: IncomeBox): ReactElement => {
    const answer = answers.income[box]
    const id = `g:income:${box}`
    const change = (patch: Partial<IncomeAnswer>, field: string): void => {
      if (answer === null) return
      keep({ ...answers, income: { ...answers.income, [box]: { ...answer, ...patch } } })
      clear([`${id}:${field}`])
    }
    return (
      <OptionBox
        key={box}
        id={`${id}:box`}
        label={INCOME_BOXES[box]}
        checked={answer !== null}
        selectedWord={SELECTED}
        onChange={(checked) => toggleIncome(box, checked)}
      >
        {answer === null ? null : (
          <fieldset className={styles.fields}>
            <legend className={styles.fieldsLegend}>{INCOME_BOXES[box]}</legend>
            <DayPicker
              id={`${id}:expectedOn`}
              label="Day I expect it"
              plan={plan}
              value={answer.expectedOn}
              onChange={(value) => change({ expectedOn: value }, 'expectedOn')}
              otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I expect it' }}
              unknownLabel="I don't know"
              error={errors.get(`${id}:expectedOn`)}
            />
            <MoneyField
              id={`${id}:amount`}
              label="Amount"
              value={answer.amount}
              allowUnknown
              onChange={(value) => change({ amount: value }, 'amount')}
              error={errors.get(`${id}:amount`)}
            />
            <DayPicker
              id={`${id}:usableOn`}
              label="Day I can use it"
              plan={plan}
              value={answer.usableOn}
              onChange={(value) => change({ usableOn: value }, 'usableOn')}
              otherDate={{ optionLabel: 'Another date', fieldLabel: 'Date I can use it' }}
              unknownLabel="I don't know"
              error={errors.get(`${id}:usableOn`)}
            />
            <StatusChoice
              id={`${id}:method`}
              legend="How it will be paid"
              options={METHOD_ORDER.map((value) => ({ value, label: payMethodWords[value] }))}
              value={answer.method}
              onChange={(value) => change({ method: pick(METHOD_ORDER, value) ?? 'unknown' }, 'method')}
              error={errors.get(`${id}:method`)}
            />
          </fieldset>
        )}
      </OptionBox>
    )
  }

  // ----- the steps -----

  const welcome = (
    <>
      <p>{WELCOME_FIRST}</p>
      <p>{WELCOME_SECOND}</p>
    </>
  )

  const fee = answers.cardFee
  const have = (
    <>
      <fieldset className={styles.boxes}>
        <legend className={styles.boxesLegend}>{CHOOSE_ALL}</legend>
        <OptionBox
          id="g:have:releaseCard"
          label={HAVE_BOXES.releaseCard}
          checked={answers.have.releaseCard}
          selectedWord={SELECTED}
          onChange={(checked) => haveBox('releaseCard', checked)}
        >
          <MoneyField
            id="g:card"
            label="Money on my release card"
            value={answers.card}
            allowUnknown
            onChange={(value) => {
              keep({ ...answers, card: value })
              clear(['g:card'])
            }}
            error={errors.get('g:card')}
          />
          <StatusChoice
            id="g:cardAccess"
            legend="Card access"
            hint="Can the card be used today?"
            options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
            value={answers.cardAccess}
            onChange={(value) => keep({ ...answers, cardAccess: pick(ACCESS_ORDER, value) })}
            error={errors.get('g:cardAccess')}
          />
          <div className={styles.note}>
            {CARD_NOTE.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          {fee === null ? (
            <button
              type="button"
              id="g:cardFee:add"
              className={controls.plain}
              onClick={() => {
                keep({ ...answers, cardFee: newCostAnswer() })
                pendingFocus.current = 'g:cardFee:amount'
              }}
            >
              {ADD_CARD_FEE}
            </button>
          ) : (
            <CostFields
              id="g:cardFee"
              legend="Release card fee"
              answer={fee}
              plan={plan}
              errors={errors}
              noWay
              bank={false}
              onChange={(next, cleared) => {
                keep({ ...answers, cardFee: next })
                clear(cleared)
              }}
            >
              <button
                type="button"
                className={controls.plain}
                onClick={() => {
                  keep({ ...answers, cardFee: null })
                  pendingFocus.current = 'g:cardFee:add'
                }}
              >
                {REMOVE_FEE}
              </button>
            </CostFields>
          )}
        </OptionBox>
        <OptionBox
          id="g:have:cash"
          label={HAVE_BOXES.cash}
          checked={answers.have.cash}
          selectedWord={SELECTED}
          onChange={(checked) => haveBox('cash', checked)}
        >
          <MoneyField
            id="g:cash"
            label="Cash"
            value={answers.cash}
            allowUnknown
            onChange={(value) => {
              keep({ ...answers, cash: value })
              clear(['g:cash'])
            }}
            error={errors.get('g:cash')}
          />
        </OptionBox>
        <OptionBox
          id="g:have:bank"
          label={HAVE_BOXES.bank}
          checked={answers.have.bank}
          selectedWord={SELECTED}
          onChange={(checked) => haveBox('bank', checked)}
        >
          {BANK_NOTE.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </OptionBox>
      </fieldset>
      <p>{PLAN_LINE}</p>
      <StatusChoice
        id="g:length"
        legend="How long is this plan?"
        hint={planLengthHint}
        options={[
          { value: '14', label: planLengthWords[14] },
          { value: '21', label: planLengthWords[21] },
          { value: 'unsure', label: planLengthUnsureLabel },
        ]}
        value={answers.length}
        onChange={(value) => keep({ ...answers, length: value === '21' ? '21' : value === 'unsure' ? 'unsure' : '14' })}
        error={errors.get('g:length')}
        describedByIds={answers.length === 'unsure' ? [UNSURE_NOTE_ID] : []}
      />
      {answers.length === 'unsure' ? <p id={UNSURE_NOTE_ID}>{planLengthUnsureNote}</p> : null}
    </>
  )

  const everyday = (
    <fieldset className={styles.boxes}>
      <legend className={styles.boxesLegend}>{CHOOSE_ALL}</legend>
      {EVERYDAY_ORDER.map((box) => costBox('everyday', box, EVERYDAY_BOXES[box]))}
    </fieldset>
  )

  const owed = (
    <fieldset className={styles.boxes}>
      <legend className={styles.boxesLegend}>{CHOOSE_ALL}</legend>
      {OWED_ORDER.map((box) =>
        costBox(
          'owed',
          box,
          OWED_BOXES[box],
          box === 'childSupport' ? CHILD_SUPPORT_LINE : box === 'collection' ? COLLECTION_LINE : undefined,
        ),
      )}
    </fieldset>
  )

  const several = INCOME_ORDER.filter((box) => answers.income[box] !== null).length >= 2
  const income = (
    <>
      <p>{INCOME_LINE}</p>
      <fieldset className={styles.boxes}>
        <legend className={styles.boxesLegend}>{INCOME_LEGEND}</legend>
        {INCOME_ORDER.map(incomeBox)}
      </fieldset>
      {several ? <p>{SEVERAL_INCOMES}</p> : null}
    </>
  )

  const listed = guidedSummary(answers, today)
  const ready = (
    <>
      {listed.empty ? (
        <p>{NOTHING_ANSWERED}</p>
      ) : (
        <>
          <p>{READY_LINE}</p>
          <ul className={styles.summaryList}>
            {listed.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      )}
    </>
  )

  const body = [welcome, have, everyday, owed, income, ready][step - 1] ?? welcome
  const none = nothingAnswered(answers)

  return (
    <>
      <ScreenHeading>{SCREEN_HEADING}</ScreenHeading>
      <output className={styles.progress}>{progressLine(step)}</output>
      <h2 id={STEP_HEADING_ID} tabIndex={-1} className={styles.stepHeading}>
        {stepHeading}
      </h2>
      {summary.length === 0 ? null : (
        <output className={styles.summary}>
          {summary.map((line) => (
            <span key={line} className={styles.summaryLine}>
              {line}
            </span>
          ))}
        </output>
      )}
      {body}
      {step === STEPS.length ? (
        <button type="button" className={controls.primary} onClick={none ? () => navigate('enter') : finish}>
          {none ? SKIP : SEE_PICTURE}
        </button>
      ) : (
        <button type="button" className={controls.primary} onClick={onNext}>
          {NEXT}
        </button>
      )}
      <div className={styles.actions}>
        <button type="button" className={controls.plain} onClick={onBack}>
          {BACK}
        </button>
        {step === 1 ? (
          <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
            {SKIP}
          </button>
        ) : null}
      </div>
    </>
  )
}
