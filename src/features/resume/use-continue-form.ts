// src/features/resume/use-continue-form.ts
// State, draft mutations, code-grid dispatch, and rebuild orchestration for ContinueScreen.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useContinueDraft } from '../../app/memory'
import { useSession } from '../../app/session-store'
import { todayLocal } from '../../app/today'
import { focusField } from '../../design/primitives/focus-field'
import { newCostDraft, nextCostKey, type CostDraft } from '../../design/primitives/forms/cost-draft'
import { ADD_ID } from '../../design/primitives/forms/costs-section'
import { errorSummary, type FieldError } from '../../design/primitives/forms/field-errors'
import { errorsAfterPayRemoval, payField } from '../../design/primitives/forms/income-draft'
import { ADD_PAY_ID } from '../../design/primitives/forms/pay-section'
import {
  MAX_INCOMES,
  planWindow,
  type Analysis,
  type ExampleId,
  type PastOccurrence,
  type PlanWindow,
  type ReturnReplay,
  type ReturnValues,
  type Session,
  type TypedWord,
} from '../../domain'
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
import { CODE_ERROR_ID, CODE_ID } from './code-panel'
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
  type AnswerKey,
  type ContinueDraft,
  type PastAnswerDraft,
} from './continue-form'
import { continueWords } from './continue-words'
import { RESULT_ID } from './result'

export const ADD_WITHDRAWAL_ID = 'add-withdrawal'
export const ADD_OWED_ID = 's:add'
export const ADD_HARDSHIP_ID = 'h:add'
export const ADD_ACTION_ID = 'act:add'
const BLANK = { text: '', choice: 'typed' } as const

export type Shown = {
  values: ReturnValues
  replay: ReturnReplay
  questions: PastOccurrence[]
  answers: ReadonlyMap<AnswerKey, PastAnswerDraft>
  plan: PlanWindow
  fromCode: boolean
  fictional: ExampleId | null
}

export function useContinueForm() {
  const { session, dispatch } = useSession()
  const holder = useContinueDraft()
  const [today] = useState(todayLocal)
  const [draft, setDraft] = useState<ContinueDraft>(() => holder.read()?.draft ?? newContinueDraft())
  const stored = useRef<Session | null>(holder.read()?.stored ?? null)
  const [errors, setErrors] = useState<ReadonlyMap<string, string>>(() => new Map())
  const [summary, setSummary] = useState('')
  const [openCost, setOpenCost] = useState<string[]>([])
  const [shown, setShown] = useState<Shown | null>(null)
  const [codeGrid, setCodeGrid] = useState<CodeGrid>(emptyGrid)
  const [codeProblem, setCodeProblem] = useState<string | null>(null)
  const [addErrors, setAddErrors] = useState<{ hardship: boolean; owed: boolean }>({ hardship: false, owed: false })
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

  const setFocus = (id: string): void => {
    pendingFocus.current = id
  }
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
  const dropFields = (prefix: string): void => {
    const rest = new Map([...errors].filter(([field]) => !field.startsWith(prefix)))
    if (rest.size !== errors.size) {
      setErrors(rest)
      if (rest.size === 0) setSummary('')
    }
  }

  const changeCost = (next: CostDraft, fields: string[]): void => change(changeCostRow(draft, next), fields)
  const removeCost = (key: string): void => {
    const prefix = `c:${key}:`
    const rest = new Map([...errors].filter(([field]) => !field.startsWith(prefix)))
    keep(removeCostRow(draft, key))
    setErrors(rest)
    if (rest.size === 0) setSummary('')
    setOpenCost(openCost.filter((other) => other !== key))
    setFocus(ADD_ID)
  }
  const addCost = (): void => {
    const key = nextCostKey(draft.costs)
    keep({ ...draft, costs: [...draft.costs, newCostDraft(key)] })
    setOpenCost([key])
    setFocus(`c:${key}:label`)
  }

  const addWithdrawal = (): void => {
    const key = nextKey(
      'w',
      draft.withdrawals.map((w) => w.key),
    )
    keep({
      ...draft,
      withdrawals: [...draft.withdrawals, { key, on: { kind: 'none' }, cashReceived: { ...BLANK }, fee: { ...BLANK } }],
    })
    setFocus(`w:${key}:on`)
  }
  const addOwed = (): void => {
    if (eligibleOwed(draft).length === 0) {
      setAddErrors({ ...addErrors, owed: true })
      setFocus('s:add-error')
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
    setFocus(`s:${key}:cost`)
  }
  const addHardship = (): void => {
    if (eligibleHardship(draft).length === 0) {
      setAddErrors({ ...addErrors, hardship: true })
      setFocus('h:add-error')
      return
    }
    setAddErrors({ ...addErrors, hardship: false })
    keep({ ...draft, hardship: newHardshipBlock() })
    setFocus('h:cost')
  }
  const addAction = (): void => {
    const key = nextKey(
      'a',
      draft.actions.map((a) => a.key),
    )
    keep({ ...draft, actions: [...draft.actions, newActionBlock(key)] })
    setFocus(`act:${key}:subject`)
  }
  const addIncome = (): void => {
    if (draft.incomes.length >= MAX_INCOMES) return
    keep({ ...draft, incomes: [...draft.incomes, newContinueIncome()] })
    setFocus(payField(draft.incomes.length, 'source'))
  }
  const removeIncome = (index: number): void => {
    keep({ ...draft, incomes: draft.incomes.filter((_, at) => at !== index) })
    if (errors.size > 0) {
      const rest = errorsAfterPayRemoval(errors, index)
      setErrors(rest)
      if (rest.size === 0) setSummary('')
    }
    setFocus(ADD_PAY_ID)
  }
  const addHardshipExtra = (): void => {
    if (draft.hardship === null || draft.hardship.extras.length >= 2) return
    const key = nextKey(
      'x',
      draft.hardship.extras.map((x) => x.key),
    )
    keep({
      ...draft,
      hardship: { ...draft.hardship, extras: [...draft.hardship.extras, newExtraRow(key)] },
    })
    setFocus(`h:x:${key}:amount`)
  }
  const removeHardshipExtra = (key: string): void => {
    if (draft.hardship === null) return
    keep({
      ...draft,
      hardship: { ...draft.hardship, extras: draft.hardship.extras.filter((x) => x.key !== key) },
    })
    dropFields(`h:x:${key}:`)
    setFocus('h:add-extra')
  }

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
    setFocus(noHardship ? 'h:remove' : first.field)
  }
  const press = (): void => {
    const built = rebuild(draft)
    if (!built.ok) return showErrors(built.errors)
    const answers: ReadonlyMap<AnswerKey, PastAnswerDraft> = new Map()
    const last = send(commandsFor(built.replay.commands, built.questions, answers))
    if (last === null) return failSave()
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
    setFocus(RESULT_ID)
  }

  const analysis = useMemo(() => analyseGrid(codeGrid), [codeGrid])
  const focusSlot = (pos: SlotPos | null, afterRender = true): void => {
    if (pos === null) return
    const id = slotId(pos.row + 1, pos.col + 1)
    if (afterRender) setFocus(id)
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
  const readFrom = (read: Analysis, status: string): void => {
    const found = readCode(read)
    if (!found.ok) {
      setCodeProblem(codeMessage(found.outcome))
      setFocus(CODE_ERROR_ID)
      return
    }
    const { rebuilt, plan: codePlan, fictional } = found
    const last = send(commandsFor(rebuilt.replay.commands, rebuilt.questions, new Map(), fictional))
    if (last === null) {
      stored.current = null
      holder.write({ draft, stored: null })
      setShown(null)
      setCodeProblem(continueWords.saveFailed)
      setFocus(CODE_ERROR_ID)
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
    setFocus(RESULT_ID)
  }
  const readTheCode = (): void => readFrom(analysis, codeWords.read47)
  const scanned = (words: string[]): void => {
    const nextGrid = gridFromWords(words)
    setCodeGrid(nextGrid)
    setCodeProblem(null)
    readFrom(analyseGrid(nextGrid), codeWords.statusRead)
  }
  const useSuggestion = (word: TypedWord, replacement: string): void => {
    setCodeGrid(replaceCellWord(codeGrid, word.line, word.place, replacement))
    setCodeProblem(null)
    setFocus(slotId(word.line, word.place))
  }
  const clearCode = (): void => {
    setCodeGrid(emptyGrid())
    setCodeProblem(null)
    setFocus(CODE_ID)
  }
  const answer = (key: AnswerKey, given: PastAnswerDraft): void => {
    if (shown === null) return
    const answers = new Map(shown.answers).set(key, given)
    const last = send(commandsFor(shown.replay.commands, shown.questions, answers, shown.fictional))
    if (last === null) return failSave()
    stored.current = last
    holder.write({ draft, stored: last })
    setShown({ ...shown, answers })
    setSummary(continueWords.updated)
  }
  const resetShown = (): void => {
    if (shown !== null && shown.fromCode) {
      dispatch({ type: 'clear' })
      stored.current = null
      holder.drop()
    }
    const nextFocus = shown?.fromCode ? CODE_ID : 'start'
    setShown(null)
    setSummary('')
    setFocus(nextFocus)
  }

  return {
    session,
    today,
    draft,
    errors,
    summary,
    openCost,
    setOpenCost,
    shown,
    codeGrid,
    codeProblem,
    addErrors,
    plan,
    asOf,
    end,
    cardUsable,
    analysis,
    setFocus,
    keep,
    change,
    dropFields,
    changeCost,
    removeCost,
    addCost,
    addWithdrawal,
    addOwed,
    addHardship,
    addAction,
    addIncome,
    removeIncome,
    addHardshipExtra,
    removeHardshipExtra,
    press,
    updateCell,
    pasteCell,
    advanceCell,
    backCell,
    appendLine,
    readTheCode,
    scanned,
    useSuggestion,
    clearCode,
    answer,
    resetShown,
  }
}

export type ContinueFormState = ReturnType<typeof useContinueForm>
