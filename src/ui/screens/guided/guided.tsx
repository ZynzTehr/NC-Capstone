// src/ui/screens/guided/guided.tsx
// The guided start: a few optional questions before the money picture, one panel to a step, in the style of a quiz card.
// It builds an Enter draft and creates the session through Enter's own commands. Nothing typed here reaches a URL, a
// history state, storage or a request.
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { cardAccessWords, payMethodWords, type CardAccess, type PlanWindow } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { DayPicker } from '../../parts/day-picker'
import { focusField } from '../../parts/focus-field'
import { MoneyField } from '../../parts/money-field'
import { OptionRow, optionButtonId, optionPanelId, type OptionSpec } from '../../parts/option-row'
import { PlanEndField } from '../../parts/plan-end-field'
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
import { BankFields } from '../enter/bank-section'
import { BillFields } from './bill-fields'
import { CostFields } from './cost-fields'
import {
  answeredCount,
  bankOffered,
  BILL_ORDER,
  BILL_REPEATS,
  clearOption,
  emptyAnswers,
  PLAN_END_ID,
  planLengthOf,
  rebaseAnswers,
  errorsAfterRemoval,
  EVERYDAY_ORDER,
  finishGuided,
  firstOption,
  guidedSummary,
  INCOME_ORDER,
  newBillAnswer,
  newCostAnswer,
  newIncomeAnswer,
  nextStep,
  nothingAnswered,
  optionAnswered,
  optionOfControl,
  previousStep,
  progressLine,
  progressSegments,
  stepErrors,
  STEPS,
  type BillAnswer,
  type BillBox,
  type CostAnswer,
  type EverydayBox,
  type GuidedAnswers,
  type IncomeAnswer,
  type IncomeBox,
  type OptionId,
} from './guided-form'
import {
  ADD_BILL,
  ADD_CARD_FEE,
  ADD_COST,
  answeredWords,
  BACK,
  BACK_ARROW,
  BANK_PANEL_LEAD,
  BILL_GROUP,
  CARD_NOTE,
  CHILD_SUPPORT_LINE,
  CHOOSE_ALL,
  COLLECTION_LINE,
  COST_GROUP,
  EVERYDAY_OPTIONS,
  FEE_GROUP,
  HAVE_OPTIONS,
  INCOME_BOXES,
  INCOME_LEGEND,
  INCOME_LINE,
  itemGroupName,
  NEXT,
  NEXT_ARROW,
  NOTHING_ANSWERED,
  OWED_OPTIONS,
  PLAN_HINT,
  PLAN_LEAD,
  READY_LINE,
  REMOVE,
  REMOVE_BILL,
  REMOVE_COST,
  REMOVE_FEE,
  removeWords,
  SCREEN_HEADING,
  SEE_PICTURE,
  SEVERAL_INCOMES,
  SKIP,
  WELCOME_FIRST,
  WELCOME_SECOND,
  needsChangeLine,
} from './guided-words'
import styles from './guided.module.css'

const STEP_HEADING_ID = 'guided-step-heading'
/** The paragraph above step 5's options, which describes the group. Steps 2 to 4 have no line before their options. */
const INCOME_LINE_ID = 'guided-income-line'
const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']

type Errors = ReadonlyMap<string, string>
const NO_ERRORS: Errors = new Map()

/** The start of the ids of the controls an option holds, so Remove can take its errors away with its answers. */
function errorPrefixes(id: OptionId): string[] {
  switch (id) {
    case 'releaseCard':
      return ['g:card', 'g:cardFees:']
    case 'cash':
      return ['g:cash']
    case 'bank':
      return []
    case 'extraCost':
      return ['g:extraCosts:']
    case 'extraBill':
      return ['g:extraBills:']
    case 'food':
    case 'transport':
      return [`g:everyday:${id}:`]
    case 'job':
    case 'socialSecurity':
    case 'unemployment':
    case 'other':
      return [`g:income:${id}:`]
    default:
      return [`g:bills:${id}:`]
  }
}

export function Guided(): ReactElement {
  const navigate = useNavigate()
  const back = useBack()
  const { dispatch } = useSession()
  const holder = useGuidedDraft()
  const entry = useEntryDraft()
  const [today] = useState(todayLocal)
  const [answers, setAnswers] = useState<GuidedAnswers>(() =>
    rebaseAnswers(holder.read()?.answers ?? emptyAnswers(today), today),
  )
  const [step, setStep] = useState<number>(() => holder.read()?.step ?? 1)
  const [errors, setErrors] = useState<Errors>(NO_ERRORS)
  const [summary, setSummary] = useState<string[]>([])
  // The option whose fields are open. Every arrival at a step starts with none open, and the holder does not keep it.
  const [open, setOpen] = useState<string | null>(null)
  // The control to focus once the next render has put it on the page: a step's heading, or the first control in error.
  const pendingFocus = useRef<string | null>(null)
  /** The option Next or Back moved focus to, which shows the focus ring however the step was reached. */
  const arrivedAt = useRef<string | null>(null)

  // The option just opened, when it holds a field in error: its first such field is scrolled into view once it is on the
  // page. Focus stays on the option.
  const pendingScroll = useRef<string | null>(null)

  useEffect(() => {
    const scrollTo = pendingScroll.current
    if (scrollTo !== null) {
      pendingScroll.current = null
      document
        .getElementById(optionPanelId(scrollTo))
        ?.querySelector('[data-needs-change]')
        ?.scrollIntoView({ block: 'nearest' })
    }
    const target = pendingFocus.current
    if (target === null) return
    pendingFocus.current = null
    focusField(target)
    // A browser draws no focus ring after a mouse press, so the option that Next or Back focused would look unchanged.
    // It is marked until focus leaves it, and the mark shows the ring.
    if (arrivedAt.current === target) {
      arrivedAt.current = null
      const button = document.getElementById(target)
      if (button !== null && document.activeElement === button) {
        button.dataset['arrived'] = ''
        button.addEventListener('blur', () => delete button.dataset['arrived'], { once: true })
      }
    }
  })

  const plan: PlanWindow = { start: today, lengthDays: planLengthOf(answers, today) }
  const stepId = STEPS[step - 1]?.id ?? 'welcome'
  const stepHeading = STEPS[step - 1]?.heading ?? ''

  const keep = (next: GuidedAnswers, at: number = step): void => {
    setAnswers(next)
    holdGuided(holder, { answers: next, step: at })
  }
  const goTo = (to: number): void => {
    const first = firstOption(to)
    setStep(to)
    // Steps 2 to 5 arrive with their first option open, so its fields show at once (the owner's word of 2026-12-05).
    // Opening is not answering: an option counts only once a field in it holds information.
    setOpen(first)
    holdGuided(holder, { answers, step: to })
    pendingFocus.current = first === null ? STEP_HEADING_ID : optionButtonId(first)
    arrivedAt.current = first === null ? null : optionButtonId(first)
  }
  /** Keeps the errors in `rest`, and the count in the summary true to them. */
  const keepErrors = (rest: Errors): void => {
    setErrors(rest)
    setSummary(
      rest.size === 0 ? [] : summary.map((line, at) => (at === summary.length - 1 ? errorSummary(rest.size) : line)),
    )
  }
  const clear = (fields: string[]): void => {
    if (!fields.some((field) => errors.has(field))) return
    const rest = new Map(errors)
    for (const field of fields) rest.delete(field)
    keepErrors(rest)
  }
  /** The options that hold a control in error: each says so on its button, whether or not its panel is open. */
  const flagged = new Set<string>(
    [...errors.keys()].flatMap((field) => {
      const found = optionOfControl(field)
      return found === null ? [] : [found]
    }),
  )

  /** An option is pressed: it opens or closes, and one that holds a field in error is opened with that field in view. */
  const openOption = (next: string | null): void => {
    setOpen(next)
    pendingScroll.current = next !== null && flagged.has(next) ? next : null
  }

  const onNext = (): void => {
    const found = stepErrors(answers, stepId)
    if (found.length > 0) {
      setErrors(new Map(found.map((error) => [error.field, error.message])))
      setSummary([errorSummary(found.length)])
      pendingFocus.current = found[0]?.field ?? null
      setOpen(optionOfControl(found[0]?.field ?? ''))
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
      const at = STEPS.findIndex((entryStep) => entryStep.id === first.step) + 1
      setSummary([needsChangeLine(at), errorSummary(result.errors.length)])
      setStep(at)
      setOpen(optionOfControl(first.id))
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
    // The session exists now, so the answers are dropped with the Enter draft: nothing typed stays held in the guided start.
    entry.drop()
    holder.drop()
    navigate('picture')
  }

  // ----- the options -----

  /** Remove: clears what the option holds, closes its panel and returns focus to the option. */
  const remove = (id: OptionId): void => {
    keep(clearOption(answers, id))
    setOpen(null)
    const prefixes = errorPrefixes(id)
    keepErrors(new Map([...errors].filter(([field]) => !prefixes.some((prefix) => field.startsWith(prefix)))))
    pendingFocus.current = optionButtonId(id)
  }
  const removeButton = (id: OptionId, label: string): ReactElement => (
    <button
      type="button"
      className={`${controls.plain} ${styles.panelButtons}`}
      aria-label={removeWords(label)}
      onClick={() => remove(id)}
    >
      {REMOVE}
    </button>
  )
  const spec = (id: OptionId, label: string, panel: ReactNode): OptionSpec => ({
    id,
    label,
    answered: optionAnswered(answers, id),
    error: flagged.has(id),
    panel,
  })

  const costOption = (box: EverydayBox): OptionSpec => {
    const id = `g:everyday:${box}`
    const answer = answers.everyday[box] ?? newCostAnswer()
    return spec(
      box,
      EVERYDAY_OPTIONS[box],
      <CostFields
        id={id}
        answer={answer}
        plan={plan}
        errors={errors}
        bank={bankOffered(answers)}
        onChange={(next, cleared) => {
          keep({ ...answers, everyday: { ...answers.everyday, [box]: next } })
          clear(cleared)
        }}
      >
        {removeButton(box, EVERYDAY_OPTIONS[box])}
      </CostFields>,
    )
  }

  /** The items of Add another cost: always at least one, so the panel stays usable. */
  const costItems: CostAnswer[] = answers.extraCosts.length === 0 ? [newCostAnswer()] : answers.extraCosts
  const extraCostOption = (): OptionSpec =>
    spec(
      'extraCost',
      EVERYDAY_OPTIONS.extra,
      <>
        {costItems.map((item, index) => (
          <CostFields
            key={`cost${index}`}
            id={`g:extraCosts:${index}`}
            legend={itemGroupName(COST_GROUP, index, costItems.length)}
            answer={item}
            plan={plan}
            errors={errors}
            named
            bank={bankOffered(answers)}
            onChange={(next, cleared) => {
              keep({ ...answers, extraCosts: costItems.map((entryItem, at) => (at === index ? next : entryItem)) })
              clear(cleared)
            }}
          >
            <button
              type="button"
              className={controls.plain}
              onClick={() => {
                const rest = costItems.filter((_, at) => at !== index)
                keep({ ...answers, extraCosts: rest.length === 0 ? [newCostAnswer()] : rest })
                keepErrors(errorsAfterRemoval(errors, 'g:extraCosts:', index, rest.length > 0))
                pendingFocus.current = 'g:extraCosts:add'
              }}
            >
              {REMOVE_COST}
            </button>
          </CostFields>
        ))}
        <button
          type="button"
          id="g:extraCosts:add"
          className={`${controls.plain} ${styles.panelButtons}`}
          onClick={() => {
            keep({ ...answers, extraCosts: [...costItems, newCostAnswer()] })
            pendingFocus.current = `g:extraCosts:${costItems.length}:name`
          }}
        >
          {ADD_COST}
        </button>
      </>,
    )

  const billOption = (box: BillBox, note?: string): OptionSpec => {
    const answer = answers.bills[box] ?? newBillAnswer(BILL_REPEATS[box])
    return spec(
      box,
      OWED_OPTIONS[box],
      <BillFields
        id={`g:bills:${box}`}
        answer={answer}
        errors={errors}
        creditCard={box === 'creditCard'}
        bank={bankOffered(answers)}
        {...(note === undefined ? {} : { note })}
        onChange={(next, cleared) => {
          keep({ ...answers, bills: { ...answers.bills, [box]: next } })
          clear(cleared)
        }}
      >
        {removeButton(box, OWED_OPTIONS[box])}
      </BillFields>,
    )
  }

  const billItems: BillAnswer[] =
    answers.extraBills.length === 0 ? [newBillAnswer(BILL_REPEATS.extraBill)] : answers.extraBills
  const extraBillOption = (): OptionSpec =>
    spec(
      'extraBill',
      OWED_OPTIONS.extra,
      <>
        {billItems.map((item, index) => (
          <BillFields
            key={`bill${index}`}
            id={`g:extraBills:${index}`}
            legend={itemGroupName(BILL_GROUP, index, billItems.length)}
            answer={item}
            errors={errors}
            named
            bank={bankOffered(answers)}
            onChange={(next, cleared) => {
              keep({ ...answers, extraBills: billItems.map((entryItem, at) => (at === index ? next : entryItem)) })
              clear(cleared)
            }}
          >
            <button
              type="button"
              className={controls.plain}
              onClick={() => {
                const rest = billItems.filter((_, at) => at !== index)
                keep({
                  ...answers,
                  extraBills: rest.length === 0 ? [newBillAnswer(BILL_REPEATS.extraBill)] : rest,
                })
                keepErrors(errorsAfterRemoval(errors, 'g:extraBills:', index, rest.length > 0))
                pendingFocus.current = 'g:extraBills:add'
              }}
            >
              {REMOVE_BILL}
            </button>
          </BillFields>
        ))}
        <button
          type="button"
          id="g:extraBills:add"
          className={`${controls.plain} ${styles.panelButtons}`}
          onClick={() => {
            keep({ ...answers, extraBills: [...billItems, newBillAnswer(BILL_REPEATS.extraBill)] })
            pendingFocus.current = `g:extraBills:${billItems.length}:name`
          }}
        >
          {ADD_BILL}
        </button>
      </>,
    )

  const incomeOption = (box: IncomeBox): OptionSpec => {
    const answer = answers.income[box] ?? newIncomeAnswer()
    const id = `g:income:${box}`
    const change = (patch: Partial<IncomeAnswer>, field: string): void => {
      keep({ ...answers, income: { ...answers.income, [box]: { ...answer, ...patch } } })
      clear([`${id}:${field}`])
    }
    return spec(
      box,
      INCOME_BOXES[box],
      <>
        <div className={`${styles.cols} ${styles.income}`}>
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
            inline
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
        </div>
        <StatusChoice
          id={`${id}:method`}
          across
          legend="How it will be paid"
          options={METHOD_ORDER.map((value) => ({ value, label: payMethodWords[value] }))}
          value={answer.method}
          onChange={(value) => change({ method: pick(METHOD_ORDER, value) ?? 'unknown' }, 'method')}
          error={errors.get(`${id}:method`)}
        />
        {removeButton(box, INCOME_BOXES[box])}
      </>,
    )
  }

  // ----- the steps -----

  const welcome = (
    <>
      <p>{WELCOME_FIRST}</p>
      <p>{WELCOME_SECOND}</p>
      <div className={styles.plan}>
        <div>
          <p className={styles.planLead}>{PLAN_LEAD}</p>
          <p className={styles.planHint}>{PLAN_HINT}</p>
        </div>
        <div className={styles.planEnd}>
          <PlanEndField
            id={PLAN_END_ID}
            start={answers.day1}
            end={answers.end}
            unsure={answers.unsure}
            level
            onEnd={(value) => {
              keep({ ...answers, end: value, unsure: false })
              clear([PLAN_END_ID])
            }}
            onUnsure={(on) => {
              keep({ ...answers, unsure: on })
              clear([PLAN_END_ID])
            }}
            error={errors.get(PLAN_END_ID)}
          />
        </div>
      </div>
    </>
  )

  /** The Release card panel: the advisory first, then the amount, the access and the fees. */
  const releaseCardOption = (): OptionSpec =>
    spec(
      'releaseCard',
      HAVE_OPTIONS.releaseCard,
      <>
        <div className={styles.note}>
          {CARD_NOTE.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className={styles.pair}>
          <MoneyField
            id="g:card"
            label="Money on my release card"
            inline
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
            across
            legend="Card access"
            hint="Can the card be used today?"
            options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
            value={answers.cardAccess}
            onChange={(value) => keep({ ...answers, cardAccess: pick(ACCESS_ORDER, value) })}
            error={errors.get('g:cardAccess')}
          />
        </div>
        {answers.cardFees.map((fee, index) => (
          <CostFields
            key={`fee${index}`}
            id={`g:cardFees:${index}`}
            legend={itemGroupName(FEE_GROUP, index, answers.cardFees.length)}
            answer={fee}
            plan={plan}
            errors={errors}
            noWay
            bank={false}
            onChange={(next, cleared) => {
              keep({ ...answers, cardFees: answers.cardFees.map((entryFee, at) => (at === index ? next : entryFee)) })
              clear(cleared)
            }}
          >
            <button
              type="button"
              className={controls.plain}
              onClick={() => {
                keep({ ...answers, cardFees: answers.cardFees.filter((_, at) => at !== index) })
                keepErrors(errorsAfterRemoval(errors, 'g:cardFees:', index))
                pendingFocus.current = 'g:cardFees:add'
              }}
            >
              {REMOVE_FEE}
            </button>
          </CostFields>
        ))}
        <button
          type="button"
          id="g:cardFees:add"
          className={`${controls.plain} ${styles.panelButtons}`}
          onClick={() => {
            keep({ ...answers, cardFees: [...answers.cardFees, newCostAnswer()] })
            pendingFocus.current = `g:cardFees:${answers.cardFees.length}:amount`
          }}
        >
          {ADD_CARD_FEE}
        </button>
        {removeButton('releaseCard', HAVE_OPTIONS.releaseCard)}
      </>,
    )

  const have = (
    <>
      <OptionRow
        labelledBy={STEP_HEADING_ID}
        legend={CHOOSE_ALL}
        open={open}
        onOpen={openOption}
        options={[
          releaseCardOption(),
          spec(
            'cash',
            HAVE_OPTIONS.cash,
            <>
              <div className={styles.solo}>
                <MoneyField
                  id="g:cash"
                  label="Cash"
                  inline
                  value={answers.cash}
                  allowUnknown
                  onChange={(value) => {
                    keep({ ...answers, cash: value })
                    clear(['g:cash'])
                  }}
                  error={errors.get('g:cash')}
                />
                {removeButton('cash', HAVE_OPTIONS.cash)}
              </div>
            </>,
          ),
          spec(
            'bank',
            HAVE_OPTIONS.bank,
            <>
              <p className={styles.lead}>{BANK_PANEL_LEAD}</p>
              <div className={styles.bankPair}>
                <BankFields
                  bank={answers.bank}
                  errors={errors}
                  hint={false}
                  inline
                  idPrefix="g:"
                  onChange={(bank, field) => {
                    keep({ ...answers, bank })
                    clear([field])
                  }}
                />
                {removeButton('bank', HAVE_OPTIONS.bank)}
              </div>
            </>,
          ),
        ]}
      />
    </>
  )

  const everyday = (
    <OptionRow
      labelledBy={STEP_HEADING_ID}
      legend={CHOOSE_ALL}
      open={open}
      onOpen={openOption}
      options={[...EVERYDAY_ORDER.map(costOption), extraCostOption()]}
    />
  )

  const owed = (
    <OptionRow
      labelledBy={STEP_HEADING_ID}
      legend={CHOOSE_ALL}
      open={open}
      onOpen={openOption}
      options={[
        ...BILL_ORDER.map((box) =>
          billOption(
            box,
            box === 'childSupport' ? CHILD_SUPPORT_LINE : box === 'collection' ? COLLECTION_LINE : undefined,
          ),
        ),
        extraBillOption(),
      ]}
    />
  )

  const several = INCOME_ORDER.filter((box) => optionAnswered(answers, box)).length >= 2
  const income = (
    <>
      <p id={INCOME_LINE_ID}>{INCOME_LINE}</p>
      <OptionRow
        labelledBy={STEP_HEADING_ID}
        describedBy={INCOME_LINE_ID}
        legend={INCOME_LEGEND}
        open={open}
        onOpen={openOption}
        options={INCOME_ORDER.map(incomeOption)}
      />
      {several ? <p>{SEVERAL_INCOMES}</p> : null}
    </>
  )

  const listed = guidedSummary(answers, today)
  const ready = listed.empty ? (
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
  )

  const body = [welcome, have, everyday, owed, income, ready][step - 1] ?? welcome
  const none = nothingAnswered(answers)

  return (
    <>
      <ScreenHeading>{SCREEN_HEADING}</ScreenHeading>
      <div className={styles.panel}>
        <div className={styles.header}>
          <output className={styles.progress}>{progressLine(step)}</output>
          <span className={styles.count}>{answeredWords(answeredCount(answers))}</span>
          <div className={styles.bar} aria-hidden="true">
            {progressSegments(step).map((filled, index) => (
              <span
                key={STEPS[index]?.id}
                className={filled ? `${styles.segment} ${styles.segmentOn}` : styles.segment}
              />
            ))}
          </div>
        </div>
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
        <div className={styles.footer}>
          <button type="button" className={styles.back} onClick={onBack}>
            <span aria-hidden="true">{BACK_ARROW}</span>
            {BACK}
          </button>
          {step === STEPS.length ? (
            <button type="button" className={styles.next} onClick={none ? () => navigate('enter') : finish}>
              {none ? SKIP : SEE_PICTURE}
            </button>
          ) : (
            <button type="button" className={styles.next} onClick={onNext}>
              {NEXT}
              <span aria-hidden="true">{NEXT_ARROW}</span>
            </button>
          )}
        </div>
        {step === 1 ? (
          <div className={styles.actions}>
            <button type="button" className={controls.plain} onClick={() => navigate('enter')}>
              {SKIP}
            </button>
          </div>
        ) : null}
      </div>
    </>
  )
}
