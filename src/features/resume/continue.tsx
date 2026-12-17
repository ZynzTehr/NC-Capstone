// src/features/resume/continue.tsx
// The Continue my work screen. A person types the numbered values of a printed sheet, one box at a time. Nothing is
// parsed, stored or loaded from a file, and nothing typed reaches the session until Rebuild my figures is pressed and
// every check passes.
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react'
import {
  cardAccessWords,
  dayLabel,
  MAX_ACTIONS,
  MAX_INCOMES,
  planWindow,
  type Analysis,
  type CardAccess,
  type ExampleId,
  type PastOccurrence,
  type PlanWindow,
  type ReturnReplay,
  type ReturnValues,
  type Session,
  type TypedWord,
} from '../../domain'
import controls from '../../design/primitives/controls.module.css'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { DateField } from '../../design/primitives/date-field'
import { DayPicker } from '../../design/primitives/day-picker'
import { focusField } from '../../design/primitives/focus-field'
import { MoneyField } from '../../design/primitives/money-field'
import { StatusChoice } from '../../design/primitives/status-choice'
import { TextField } from '../../design/primitives/text-field'
import { useContinueDraft } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useSession } from '../../app/session-store'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { BankFields } from '../../design/primitives/forms/bank-section'
import { bankCounted } from '../../design/primitives/forms/bank-draft'
import { ADD_ID, CostsSection } from '../../design/primitives/forms/costs-section'
import { COSTS_LINE, newCostDraft, nextCostKey, type CostDraft } from '../../design/primitives/forms/cost-draft'
import { errorSummaryClass } from '../../design/primitives/field-error'
import enter from '../../design/primitives/surface.module.css'
import { errorSummary, type FieldError } from '../../design/primitives/forms/field-errors'
import { errorsAfterPayRemoval, payField } from '../../design/primitives/forms/income-draft'
import { ADD_PAY_ID, PaySection } from '../../design/primitives/forms/pay-section'
import { distinctNames } from '../../design/primitives/distinct-names'
import { ActionBlockView, HardshipBlockView, OwedBlock, WithdrawalBlock } from './blocks'
import { canContinue } from '../../app/can-continue'
import { readCode } from './code-form'
import {
  addLine,
  analyseGrid,
  emptyGrid,
  gridFromWords,
  nextSlot,
  pasteIntoCell,
  prevSlot,
  replaceCellWord,
  setCell,
  slotId,
  type CodeGrid,
  type SlotPos,
} from './code-grid'
import { CODE_ERROR_ID, CODE_ID, CodePanel } from './code-panel'
import { codeMessage, codeWords } from './code-words'
import {
  changeCostRow,
  commandsFor,
  eligibleHardship,
  eligibleOwed,
  newActionBlock,
  newContinueDraft,
  newContinueIncome,
  newExtraRow,
  newHardshipBlock,
  nextKey,
  planOf,
  rebuild,
  removeCostRow,
  setContinueLength,
  setContinuePlan,
  type AnswerKey,
  type ContinueDraft,
  type PastAnswerDraft,
} from './continue-form'
import { continueWords } from './continue-words'
import continueStyles from './continue.module.css'
import { RESULT_ID, ResultView } from './result'

const ACCESS_ORDER: CardAccess[] = ['available', 'unavailable', 'unknown']
const ADD_WITHDRAWAL_ID = 'add-withdrawal'
const ADD_OWED_ID = 's:add'
const ADD_HARDSHIP_ID = 'h:add'
const ADD_ACTION_ID = 'act:add'
const BLANK = { text: '', choice: 'typed' } as const

type Shown = {
  values: ReturnValues
  replay: ReturnReplay
  questions: PastOccurrence[]
  answers: ReadonlyMap<AnswerKey, PastAnswerDraft>
  /** The plan of the rebuilt values: from the boxes for a typed sheet, from the code's own dates for a code. */
  plan: PlanWindow
  /** True when the figures were rebuilt from a code. */
  fromCode: boolean
  /** The example the code says it holds, when it says so. */
  fictional: ExampleId | null
}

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

function Blocked(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  return (
    <div className={continueStyles.measure}>
      <ScreenHeading>{continueWords.heading}</ScreenHeading>
      <p>{continueWords.blocked}</p>
      <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
        Open an encrypted plan from this device
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('clear')}>
        {continueWords.clearWork}
      </button>
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        {continueWords.backToStart}
      </button>
    </div>
  )
}

function ContinueForm(): ReactElement {
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const { session, dispatch } = useSession()
  const holder = useContinueDraft()
  // Read once, while rendering, so every place list is judged on the same day.
  const [today] = useState(todayLocal)
  const [draft, setDraft] = useState<ContinueDraft>(() => holder.read()?.draft ?? newContinueDraft())
  const stored = useRef<Session | null>(holder.read()?.stored ?? null)
  const [errors, setErrors] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  const [openCost, setOpenCost] = useState<string[]>([])
  const [shown, setShown] = useState<Shown | null>(null)
  // The words of "Use my code" live here only: never in the slot, the address, the title or storage.
  const [codeGrid, setCodeGrid] = useState<CodeGrid>(emptyGrid)
  const [codeProblem, setCodeProblem] = useState<string | null>(null)
  const [addErrors, setAddErrors] = useState<{ hardship: boolean; owed: boolean }>({
    hardship: false,
    owed: false,
  })
  const pendingFocus = useRef<string | null>(null)

  useEffect(() => {
    const key = pendingFocus.current
    if (key === null) return
    pendingFocus.current = null
    focusField(key)
  })

  const plan: PlanWindow | null = planOf(draft)
  const asOf = draft.asOf.kind === 'day' ? draft.asOf.date : undefined
  const end = plan === null ? null : planWindow(plan).end
  const cardUsable = draft.card.choice !== 'noCard' && draft.cardAccess === 'available'

  const keep = (next: ContinueDraft): void => {
    setDraft(next)
    holder.write({ draft: next, stored: stored.current })
  }
  const clear = (fields: readonly string[]): void => {
    if (!fields.some((field) => errors.has(field))) return
    const rest = new Map(errors)
    for (const field of fields) rest.delete(field)
    setErrors(rest)
    if (rest.size === 0) setSummary('')
  }
  const change = (next: ContinueDraft, fields: readonly string[] = []): void => {
    keep(next)
    clear(fields)
  }

  // ---- costs
  const changeCost = (next: CostDraft, fields: string[]): void => change(changeCostRow(draft, next), fields)
  const removeCost = (key: string): void => {
    const prefix = `c:${key}:`
    const rest = new Map([...errors].filter(([field]) => !field.startsWith(prefix)))
    keep(removeCostRow(draft, key))
    setErrors(rest)
    if (rest.size === 0) setSummary('')
    setOpenCost(openCost.filter((other) => other !== key))
    pendingFocus.current = ADD_ID
  }
  const addCost = (): void => {
    const key = nextCostKey(draft.costs)
    keep({ ...draft, costs: [...draft.costs, newCostDraft(key)] })
    setOpenCost([key])
    pendingFocus.current = `c:${key}:label`
  }

  // ---- blocks
  const addWithdrawal = (): void => {
    const key = nextKey(
      'w',
      draft.withdrawals.map((w) => w.key),
    )
    keep({
      ...draft,
      withdrawals: [...draft.withdrawals, { key, on: { kind: 'none' }, cashReceived: { ...BLANK }, fee: { ...BLANK } }],
    })
    pendingFocus.current = `w:${key}:on`
  }
  const addOwed = (): void => {
    if (eligibleOwed(draft).length === 0) {
      setAddErrors({ ...addErrors, owed: true })
      pendingFocus.current = 's:add-error'
      return
    }
    setAddErrors({ ...addErrors, owed: false })
    const key = nextKey(
      's',
      draft.stillOwed.map((s) => s.key),
    )
    keep({
      ...draft,
      stillOwed: [...draft.stillOwed, { key, costKey: null, due: { kind: 'none' }, on: { kind: 'none' } }],
    })
    pendingFocus.current = `s:${key}:cost`
  }
  const addHardship = (): void => {
    if (eligibleHardship(draft).length === 0) {
      setAddErrors({ ...addErrors, hardship: true })
      pendingFocus.current = 'h:add-error'
      return
    }
    setAddErrors({ ...addErrors, hardship: false })
    keep({ ...draft, hardship: newHardshipBlock() })
    pendingFocus.current = 'h:cost'
  }
  const addAction = (): void => {
    const key = nextKey(
      'a',
      draft.actions.map((a) => a.key),
    )
    keep({ ...draft, actions: [...draft.actions, newActionBlock(key)] })
    pendingFocus.current = `act:${key}:subject`
  }
  const dropFields = (prefix: string): void => {
    const rest = new Map([...errors].filter(([field]) => !field.startsWith(prefix)))
    if (rest.size !== errors.size) {
      setErrors(rest)
      if (rest.size === 0) setSummary('')
    }
  }

  // ---- the rebuild
  const send = (commands: ReturnType<typeof commandsFor>): Session | null => {
    let last: Session | null = null
    for (const command of commands) {
      const done = dispatch(command)
      if (!done.ok) {
        dispatch({ type: 'clear' })
        return null
      }
      last = done.session
    }
    return last
  }
  const failSave = (): void => {
    stored.current = null
    holder.write({ draft, stored: null })
    setShown(null)
    setSummary(continueWords.saveFailed)
  }
  const press = (): void => {
    const built = rebuild(draft)
    if (!built.ok) {
      showErrors(built.errors)
      return
    }
    const answers: ReadonlyMap<AnswerKey, PastAnswerDraft> = new Map()
    const last = send(commandsFor(built.replay.commands, built.questions, answers))
    if (last === null) {
      failSave()
      return
    }
    stored.current = last
    holder.write({ draft, stored: last })
    setErrors(new Map())
    setShown({
      values: built.values,
      replay: built.replay,
      questions: built.questions,
      answers,
      plan: { start: built.values.planStart, lengthDays: built.values.planLength },
      fromCode: false,
      fictional: null,
    })
    setSummary(continueWords.rebuilt)
    pendingFocus.current = RESULT_ID
  }

  // ---- the code
  // Read once for each change of the grid, not on every keystroke in a box below.
  const analysis = useMemo(() => analyseGrid(codeGrid), [codeGrid])
  const focusSlot = (pos: SlotPos | null, afterRender = true): void => {
    if (pos === null) return
    const id = slotId(pos.row + 1, pos.col + 1)
    if (afterRender) pendingFocus.current = id
    else focusField(id)
  }
  const updateCell = (row: number, col: number, raw: string): void => {
    const next = setCell(codeGrid, row, col, raw)
    setCodeGrid(next.grid)
    setCodeProblem(null)
    focusSlot(next.focus, true)
  }
  const pasteCell = (row: number, col: number, pasted: string): boolean => {
    const next = pasteIntoCell(codeGrid, row, col, pasted)
    if (next === null) return false
    setCodeGrid(next.grid)
    setCodeProblem(null)
    focusSlot(next.focus, true)
    return true
  }
  const advanceCell = (row: number, col: number): void => {
    const next = nextSlot(codeGrid, row, col, analysis.expected, true)
    const grew = next.grid !== codeGrid
    if (grew) setCodeGrid(next.grid)
    focusSlot(next.focus, grew)
  }
  const backCell = (row: number, col: number): void => {
    focusSlot(prevSlot(codeGrid, row, col, analysis.expected), false)
  }
  const appendLine = (): void => {
    const next = addLine(codeGrid)
    setCodeGrid(next.grid)
    setCodeProblem(null)
    focusSlot(next.focus, true)
  }
  // `status` is what the result says: R47 for words that were typed or pasted, R54 for a square the camera read.
  const readFrom = (read: Analysis, status: string): void => {
    const found = readCode(read)
    if (!found.ok) {
      setCodeProblem(codeMessage(found.outcome))
      pendingFocus.current = CODE_ERROR_ID
      return
    }
    const { rebuilt, plan: codePlan, fictional } = found
    // The same send as the boxes: a failed send clears the session and says so.
    const last = send(commandsFor(rebuilt.replay.commands, rebuilt.questions, new Map(), fictional))
    if (last === null) {
      stored.current = null
      holder.write({ draft, stored: null })
      setShown(null)
      setCodeProblem(continueWords.saveFailed)
      pendingFocus.current = CODE_ERROR_ID
      return
    }
    stored.current = last
    holder.write({ draft, stored: last })
    setCodeProblem(null)
    setShown({
      values: rebuilt.values,
      replay: rebuilt.replay,
      questions: rebuilt.questions,
      answers: new Map(),
      plan: codePlan,
      fromCode: true,
      fictional,
    })
    setSummary(status)
    pendingFocus.current = RESULT_ID
  }
  const readTheCode = (): void => readFrom(analysis, codeWords.read47)
  // The camera read a square that is this site's own code: its words go in the grid, so "Use a different code" finds them there,
  // and the code is read at once. The camera is already off.
  const scanned = (words: string[]): void => {
    const nextGrid = gridFromWords(words)
    setCodeGrid(nextGrid)
    setCodeProblem(null)
    readFrom(analyseGrid(nextGrid), codeWords.statusRead)
  }
  const useSuggestion = (word: TypedWord, replacement: string): void => {
    setCodeGrid(replaceCellWord(codeGrid, word.line, word.place, replacement))
    setCodeProblem(null)
    pendingFocus.current = slotId(word.line, word.place)
  }
  const showErrors = (list: FieldError[]): void => {
    setErrors(new Map(list.map((error) => [error.field, error.message])))
    setSummary(errorSummary(list.length))
    const first = list[0]
    if (first === undefined) return
    const owners = list.flatMap((error) => {
      const owner = /^c:([^:]+):/.exec(error.field)?.[1]
      return owner === undefined ? [] : [owner]
    })
    if (owners.length > 0) setOpenCost([...new Set(owners)])
    const noHardship = first.field === 'h:cost' && eligibleHardship(draft).length === 0
    pendingFocus.current = noHardship ? 'h:remove' : first.field
  }
  const answer = (key: AnswerKey, given: PastAnswerDraft): void => {
    if (shown === null) return
    const answers = new Map(shown.answers).set(key, given)
    const last = send(commandsFor(shown.replay.commands, shown.questions, answers, shown.fictional))
    if (last === null) {
      failSave()
      return
    }
    stored.current = last
    holder.write({ draft, stored: last })
    setShown({ ...shown, answers })
    setSummary(continueWords.updated)
  }

  if (shown !== null) {
    const base = shown.replay.result.ok ? shown.replay.result.session : null
    return (
      <div className={continueStyles.measure}>
        <ScreenHeading>{continueWords.heading}</ScreenHeading>
        <ResultView
          session={session}
          rebuilt={base ?? session}
          plan={shown.plan}
          countedOn={shown.values.countedOn}
          questions={shown.questions}
          answers={shown.answers}
          onAnswer={answer}
          heading={shown.fromCode ? codeWords.resultHeading : continueWords.resultHeading}
          prompt={shown.fromCode ? codeWords.prompt : continueWords.prompt}
          note={shown.fromCode && shown.fictional !== null ? codeWords.fictional : undefined}
        />
        <output className={enter.summary}>{summary}</output>
        <button type="button" className={controls.primary} onClick={() => navigate('picture')}>
          {continueWords.showPicture}
        </button>
        <button
          type="button"
          className={controls.plain}
          onClick={() => {
            if (shown.fromCode) {
              dispatch({ type: 'clear' })
              stored.current = null
              holder.drop()
            }
            setShown(null)
            setSummary('')
            pendingFocus.current = shown.fromCode ? CODE_ID : 'start'
          }}
        >
          {shown.fromCode ? codeWords.another : continueWords.change}
        </button>
      </div>
    )
  }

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
      <ScreenHeading>{continueWords.heading}</ScreenHeading>
      <section aria-labelledby="continue-device-heading" className={enter.section}>
        <h2 id="continue-device-heading" className={enter.sectionHeading}>
          Open a plan saved on this device
        </h2>
        <p>
          If you chose to save an encrypted copy in this browser on your own device, you can look for it and unlock it
          with your passphrase. Nothing is checked until you ask.
        </p>
        <button type="button" className={controls.plain} onClick={chrome.openSaveOptions}>
          Open from this device
        </button>
      </section>
      <CodePanel
        grid={codeGrid}
        analysis={analysis}
        message={codeProblem}
        onCellChange={updateCell}
        onCellPaste={pasteCell}
        onAdvance={advanceCell}
        onBack={backCell}
        onAddLine={appendLine}
        onRead={readTheCode}
        onClear={() => {
          setCodeGrid(emptyGrid())
          setCodeProblem(null)
          pendingFocus.current = CODE_ID
        }}
        onSuggest={useSuggestion}
        onScanned={scanned}
      />
      <div className={continueStyles.measure}>
        <p>{continueWords.intro1}</p>
        <p>{continueWords.intro2}</p>
        <p>{continueWords.intro3}</p>

        <Section id="plan" heading={continueWords.planHeading}>
          <DateField
            id="start"
            label={continueWords.line1}
            value={draft.start}
            onChange={(value) => change(setContinuePlan(draft, value, draft.lengthDays), ['start', 'asOf'])}
            error={errors.get('start')}
          />
          <TextField
            id="lengthDays"
            label={continueWords.line2}
            hint={continueWords.line2Hint}
            value={draft.lengthText}
            maxLength={10}
            inputMode="numeric"
            onChange={(value) => change(setContinueLength(draft, value), ['lengthDays', 'asOf'])}
            error={errors.get('lengthDays')}
          />
          {plan === null || end === null ? null : <p>{`Plan end: ${dayLabel(plan, end)}`}</p>}
          <DayPicker
            id="asOf"
            label={continueWords.line3}
            hint={continueWords.line3Hint}
            plan={plan}
            value={draft.asOf}
            onChange={(value) => change({ ...draft, asOf: value }, ['asOf'])}
            error={errors.get('asOf')}
          />
        </Section>

        <Section id="money" heading={continueWords.moneyHeading}>
          <MoneyField
            id="cash"
            label={continueWords.line4}
            value={draft.cash}
            allowUnknown
            onChange={(value) => change({ ...draft, cash: value }, ['cash'])}
            error={errors.get('cash')}
          />
          <MoneyField
            id="card"
            label={continueWords.line5}
            value={draft.card}
            allowUnknown
            allowNoCard
            onChange={(value) => change({ ...draft, card: value }, ['card', 'cardAccess'])}
            error={errors.get('card')}
          />
          {noCard ? null : (
            <StatusChoice
              id="cardAccess"
              legend={continueWords.line6}
              options={ACCESS_ORDER.map((value) => ({ value, label: cardAccessWords[value] }))}
              value={draft.cardAccess}
              onChange={(value) =>
                change({ ...draft, cardAccess: ACCESS_ORDER.find((entry) => entry === value) ?? null }, ['cardAccess'])
              }
              error={errors.get('cardAccess')}
            />
          )}
        </Section>

        <Section id="bank" heading={continueWords.bankHeading} line={continueWords.bankIntro}>
          <BankFields
            bank={draft.bank}
            errors={new Map(errors)}
            onChange={(bank, field) => change({ ...draft, bank }, [field])}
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
                change(
                  { ...draft, withdrawals: draft.withdrawals.map((w) => (w.key === row.key ? { ...w, ...patch } : w)) },
                  [field],
                )
              }
              onRemove={() => {
                keep({ ...draft, withdrawals: draft.withdrawals.filter((w) => w.key !== row.key) })
                dropFields(`w:${row.key}:`)
                pendingFocus.current = ADD_WITHDRAWAL_ID
              }}
            />
          ))}
          <button type="button" id={ADD_WITHDRAWAL_ID} className={controls.plain} onClick={addWithdrawal}>
            {continueWords.addWithdrawal}
          </button>
        </Section>

        <Section id="pay" heading={continueWords.payHeading} line={continueWords.payIntro}>
          <p>{continueWords.payOrder}</p>
          <PaySection
            incomes={draft.incomes}
            plan={plan}
            errors={errors}
            onAdd={() => {
              if (draft.incomes.length >= MAX_INCOMES) return
              keep({ ...draft, incomes: [...draft.incomes, newContinueIncome()] })
              pendingFocus.current = payField(draft.incomes.length, 'source')
            }}
            onRemove={(index) => {
              keep({ ...draft, incomes: draft.incomes.filter((_, at) => at !== index) })
              if (errors.size > 0) {
                const rest = errorsAfterPayRemoval(errors, index)
                setErrors(rest)
                if (rest.size === 0) setSummary('')
              }
              pendingFocus.current = ADD_PAY_ID
            }}
            onChange={(index, patch, name) =>
              change(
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
            open={openCost}
            onOpen={(key) => {
              setOpenCost([key])
              pendingFocus.current = `c:${key}:label`
            }}
            onClose={(key) => {
              setOpenCost(openCost.filter((other) => other !== key))
              pendingFocus.current = `c:${key}:change`
            }}
            onChange={changeCost}
            onRemove={removeCost}
            onAdd={addCost}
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
                change(
                  { ...draft, stillOwed: draft.stillOwed.map((s) => (s.key === row.key ? { ...s, ...patch } : s)) },
                  [field],
                )
              }
              onRemove={() => {
                keep({ ...draft, stillOwed: draft.stillOwed.filter((s) => s.key !== row.key) })
                dropFields(`s:${row.key}:`)
                pendingFocus.current = ADD_OWED_ID
              }}
            />
          ))}
          <button
            type="button"
            id={ADD_OWED_ID}
            className={controls.plain}
            aria-describedby={addErrors.owed ? 's:add-error' : undefined}
            onClick={addOwed}
          >
            {continueWords.addOwed}
          </button>
          {addErrors.owed ? (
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
                change({ ...draft, hardship: draft.hardship === null ? null : { ...draft.hardship, ...patch } }, fields)
              }
              onChangeExtra={(key, patch, field) =>
                change(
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
              onAddExtra={() => {
                if (draft.hardship === null || draft.hardship.extras.length >= 2) return
                const key = nextKey(
                  'x',
                  draft.hardship.extras.map((x) => x.key),
                )
                keep({
                  ...draft,
                  hardship: { ...draft.hardship, extras: [...draft.hardship.extras, newExtraRow(key)] },
                })
                pendingFocus.current = `h:x:${key}:amount`
              }}
              onRemoveExtra={(key) => {
                if (draft.hardship === null) return
                keep({
                  ...draft,
                  hardship: { ...draft.hardship, extras: draft.hardship.extras.filter((x) => x.key !== key) },
                })
                dropFields(`h:x:${key}:`)
                pendingFocus.current = 'h:add-extra'
              }}
              onRemove={() => {
                keep({ ...draft, hardship: null })
                dropFields('h:')
                pendingFocus.current = ADD_HARDSHIP_ID
              }}
            />
          ) : (
            <>
              <button
                type="button"
                id={ADD_HARDSHIP_ID}
                className={controls.plain}
                aria-describedby={addErrors.hardship ? 'h:add-error' : undefined}
                onClick={addHardship}
              >
                {continueWords.addHardship}
              </button>
              {addErrors.hardship ? (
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
                change(
                  { ...draft, actions: draft.actions.map((a) => (a.key === block.key ? { ...a, record } : a)) },
                  field === `act:${block.key}:subject`
                    ? [field, `act:${block.key}:route`, `act:${block.key}:channel`]
                    : field === `act:${block.key}:route`
                      ? [field, `act:${block.key}:channel`]
                      : [field],
                )
              }
              onRemove={() => {
                keep({ ...draft, actions: draft.actions.filter((a) => a.key !== block.key) })
                dropFields(`act:${block.key}:`)
                pendingFocus.current = ADD_ACTION_ID
              }}
            />
          ))}
          {draft.actions.length >= MAX_ACTIONS ? (
            <p>{continueWords.actionsFull}</p>
          ) : (
            <button type="button" id={ADD_ACTION_ID} className={controls.plain} onClick={addAction}>
              {continueWords.addAction}
            </button>
          )}
        </Section>

        {/* On the form the summary only ever holds an error: the count of things to fix, or that nothing could be saved. It
          takes the pencil look of the error summary. The lines after a rebuild are on the result and keep the plain look. */}
        <output className={`${enter.summary} ${errorSummaryClass}`}>{summary}</output>
        <button type="button" className={controls.primary} onClick={press}>
          {continueWords.rebuild}
        </button>
        <button type="button" className={controls.plain} onClick={() => navigate('start')}>
          {continueWords.backToStart}
        </button>
      </div>
    </>
  )
}

export function ContinueScreen(): ReactElement {
  const { session } = useSession()
  const holder = useContinueDraft()
  return canContinue(session, holder.read()) ? <ContinueForm /> : <Blocked />
}
