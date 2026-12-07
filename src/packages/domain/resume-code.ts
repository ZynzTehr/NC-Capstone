// src/packages/domain/resume-code.ts
// The resume code (ticket 60): the paper's return values as words from one fixed list of 1,024, four to a line. The last
// word of each line checks that line. FROZEN from the first printed sheet: the structure below, the tables and the five
// weights are version 1, and a change to any of them is a new version and a new ticket.
//
// A code is a whole number N of lines, 1 to 63, each of four words: three data words (10 bits each) and a check word. The
// data bits run on across the data words of all the lines, most significant bit first:
//   word 1:   version (4 bits) and N (6 bits)
//   then:     the fictional mark (2 bits), the values (see `writeValues`), then zero bits to the end of the last line.
// The check word of line k is (3a + 5b + 7c + 9k, plus 13N for lines 2 and on) mod 1024 over the line's data words a, b, c.
// Every weight is odd, so a change to any single data word changes the sum by an odd weight times a non-zero difference,
// which is never 0 mod 1024. Line 1 has no term for N because N is inside word 1 and a second change from the same word
// could cancel the first.
import { assertNever } from './assert-never'
import { addDays, daysBetween, isLocalDate } from './dates'
import {
  returnLineNumbers,
  type ReturnAction,
  type ReturnCost,
  type ReturnSchedule,
  type ReturnTimingRequest,
  type ReturnValues,
  type ReturnWithdrawal,
} from './return-values'
import { RESUME_WORDS, RESUME_WORD_NUMBER } from './resume-words'
import type {
  ActionRecord,
  Amount,
  AssignedPocket,
  BankAccount,
  BankFunds,
  CardAccess,
  CostKind,
  DateValue,
  ExampleId,
  IncomeExpectation,
  IncomeSource,
  Installment,
  IssuerRelation,
  LocalDate,
  PayMethod,
  PayRepeat,
  PermittedMethod,
  ReportedFact,
  ResponseKind,
  StillOwed,
  TimingStatus,
  Tri,
} from './types'

export const RESUME_VERSION = 1
export const WORDS_PER_LINE = 4
export const MAX_RESUME_LINES = 63

/** Why a code cannot be made. Nothing is rounded or left out to make one fit. */
export type ResumeFailure = 'dateOutOfRange' | 'tooBig' | 'unknownId'
export type ResumeCode = { ok: true; words: string[]; lines: string[][] } | { ok: false; reason: ResumeFailure }

// ---------------------------------------------------------------- the frozen tables

const FICTIONAL: readonly (ExampleId | null)[] = [null, 'dana', 'renee']
const PERMITTED: readonly PermittedMethod[] = ['cash', 'card', 'either', 'bank', 'otherOrBank', 'unknown']
const ASSIGNED: readonly AssignedPocket[] = ['cash', 'card', 'bank', 'unassigned']
const COST_KINDS: readonly CostKind[] = [
  'everyday',
  'voluntaryHousehold',
  'currentCardMinimum',
  'otherBill',
  'oldDormant',
  'collector',
  'courtOrdered',
  'uncertain',
]
const ISSUERS: readonly IssuerRelation[] = ['original', 'other', 'unknown', 'notApplicable']
const PAY_METHODS: readonly PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other', 'unknown']
const TRIS: readonly Tri[] = ['yes', 'no', 'unknown']
/** Index 0 is "no key". */
const SOURCES: readonly (IncomeSource | null)[] = [null, 'job', 'socialSecurity', 'unemployment', 'other']
const REPEATS: readonly (PayRepeat | null)[] = [null, 'once', 'weekly', 'everyTwoWeeks', 'monthly']
const STATUSES: readonly TimingStatus[] = ['drafted', 'asked', 'refused', 'noAnswer', 'agreedInFull', 'agreedInPart']
/** Index 3 is "no card", so no access. */
const CARD_ACCESS: readonly (CardAccess | null)[] = ['available', 'unavailable', 'unknown', null]
const ACTION_ACCESS: readonly (CardAccess | 'notApplicable')[] = [
  'available',
  'unavailable',
  'unknown',
  'notApplicable',
]
const SUBJECTS: readonly ActionRecord['subject'][] = ['assistance', 'cardBalanceReturn']
/** Index 0 is "no key". */
const RESPONSE_KINDS: readonly (ResponseKind | null)[] = [null, 'approved', 'notApproved', 'other']
const AMOUNT_KINDS: readonly Amount['kind'][] = ['known', 'unknown', 'notEntered', 'notApplicable']
/** Index 0 is none. The route records of the register, copied on purpose. */
export const RESUME_ROUTE_IDS: readonly (string | null)[] = [null, 'california', 'somewhere-else']
/** Index 0 is none. The channel ids of those records, copied on purpose. */
export const RESUME_CHANNEL_IDS: readonly (string | null)[] = [
  null,
  'online',
  'phone',
  'mail',
  'fax',
  'in-person',
  'paper-form',
  'directory',
]
/** The 13 names the screens offer, copied from the guided start and the fixtures so that a later change of wording on a
 *  screen never changes what an old code means. A test fails when the screens' names and this table differ. */
export const RESUME_NAMES: readonly string[] = [
  'Food',
  'Bus',
  'Bus or transport',
  'Contact',
  'Family contribution',
  'Essentials',
  'Credit card minimum',
  'Rent or housing',
  'Phone',
  'Child support',
  'Collection payment',
  'Credit card bill',
  'Release card fee',
]

/** The five frozen weights: the three data words, the line's place and the number of lines. */
const DATA_WEIGHTS = [3, 5, 7] as const
const LINE_WEIGHT = 9
const COUNT_WEIGHT = 13

const EPOCH: LocalDate = '2026-01-01'
const LONG_DAY_MAX = 8191 // 13 bits, to 2048-06-05
const SHORT_DAY_MAX = 255 // 8 bits
const MAX_NAME = 60
const ESCAPE_SYMBOL = 63
const NAME_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '
const MAX_VALUE_BITS = 31

// ---------------------------------------------------------------- bits

class Cannot extends Error {
  readonly reason: ResumeFailure
  constructor(reason: ResumeFailure) {
    super(reason)
    this.reason = reason
  }
}

/** The numbers inside cannot be read. Only `readValues` throws it. */
class Unreadable extends Error {}

class Writer {
  readonly bits: number[] = []
  write(value: number, width: number): void {
    for (let place = width - 1; place >= 0; place--) this.bits.push(Math.floor(value / 2 ** place) % 2)
  }
  flag(value: boolean): void {
    this.bits.push(value ? 1 : 0)
  }
}

class Reader {
  position: number
  readonly bits: readonly number[]
  constructor(bits: readonly number[], position: number) {
    this.bits = bits
    this.position = position
  }
  read(width: number): number {
    if (this.position + width > this.bits.length) throw new Unreadable()
    let value = 0
    for (let at = 0; at < width; at++) value = value * 2 + (this.bits[this.position + at] ?? 0)
    this.position += width
    return value
  }
  flag(): boolean {
    return this.read(1) === 1
  }
  get rest(): number {
    return this.bits.length - this.position
  }
}

function bitLength(value: number): number {
  let width = 0
  while (value >= 2 ** width) width++
  return width
}

function indexIn<T>(table: readonly T[], value: T): number {
  const at = table.indexOf(value)
  if (at < 0) throw new Cannot('unknownId')
  return at
}

function entryOf<T>(table: readonly T[], index: number): T {
  const entry = table[index]
  if (entry === undefined) throw new Unreadable()
  return entry
}

function writeEnum<T>(w: Writer, table: readonly T[], value: T, width: number): void {
  w.write(indexIn(table, value), width)
}

function readEnum<T>(r: Reader, table: readonly T[], width: number): T {
  return entryOf(table, r.read(width))
}

// ---------------------------------------------------------------- numbers, days and lists

/** A whole number of cents: 1 bit for whole dollars or cents, 5 bits for the width of the value, then the value. */
function writeCents(w: Writer, cents: number): void {
  if (!Number.isInteger(cents) || cents < 0) throw new Cannot('tooBig')
  const whole = cents % 100 === 0
  const value = whole ? cents / 100 : cents
  const width = bitLength(value)
  if (width > MAX_VALUE_BITS) throw new Cannot('tooBig')
  w.flag(!whole)
  w.write(width, 5)
  w.write(value, width)
}

function readCents(r: Reader): number {
  const cents = r.flag()
  const width = r.read(5)
  const value = r.read(width)
  return cents ? value : value * 100
}

function writeAmount(w: Writer, amount: Amount): void {
  writeEnum(w, AMOUNT_KINDS, amount.kind, 2)
  if (amount.kind === 'known') writeCents(w, amount.cents)
}

function readAmount(r: Reader): Amount {
  const kind = readEnum(r, AMOUNT_KINDS, 2)
  return kind === 'known' ? { kind, cents: readCents(r) } : { kind }
}

/** A count: 2 bits, and 3 means "3 or more" with 6 more bits for the number past 3. */
function writeCount(w: Writer, count: number): void {
  if (count < 3) {
    w.write(count, 2)
    return
  }
  if (count - 3 > 63) throw new Cannot('tooBig')
  w.write(3, 2)
  w.write(count - 3, 6)
}

function readCount(r: Reader): number {
  const count = r.read(2)
  return count < 3 ? count : 3 + r.read(6)
}

function longDay(date: LocalDate): number {
  if (!isLocalDate(date)) throw new Cannot('dateOutOfRange')
  const days = daysBetween(EPOCH, date)
  if (days < 0 || days > LONG_DAY_MAX) throw new Cannot('dateOutOfRange')
  return days
}

/** A day: 1 bit, then 8 bits of days from the plan's first day, or 13 bits of days from 2026-01-01. */
function writeDay(w: Writer, date: LocalDate, first: LocalDate): void {
  if (!isLocalDate(date)) throw new Cannot('dateOutOfRange')
  const offset = daysBetween(first, date)
  if (offset >= 0 && offset <= SHORT_DAY_MAX) {
    w.flag(false)
    w.write(offset, 8)
    return
  }
  w.flag(true)
  w.write(longDay(date), 13)
}

function readDay(r: Reader, first: LocalDate): LocalDate {
  return r.flag() ? addDays(EPOCH, r.read(13)) : addDays(first, r.read(8))
}

function writeDateValue(w: Writer, value: DateValue, first: LocalDate): void {
  w.flag(value.kind === 'known')
  if (value.kind === 'known') writeDay(w, value.date, first)
}

function readDateValue(r: Reader, first: LocalDate): DateValue {
  return r.flag() ? { kind: 'known', date: readDay(r, first) } : { kind: 'unknown' }
}

function writeName(w: Writer, name: string): void {
  const preset = RESUME_NAMES.indexOf(name)
  if (preset >= 0) {
    w.flag(false)
    w.write(preset, 4)
    return
  }
  if (name.length > MAX_NAME) throw new Cannot('tooBig')
  w.flag(true)
  w.write(name.length, 6)
  for (let at = 0; at < name.length; at++) {
    const symbol = NAME_ALPHABET.indexOf(name.charAt(at))
    if (symbol >= 0) {
      w.write(symbol, 6)
    } else {
      w.write(ESCAPE_SYMBOL, 6)
      w.write(name.charCodeAt(at), 16)
    }
  }
}

function readName(r: Reader): string {
  if (!r.flag()) return entryOf(RESUME_NAMES, r.read(4))
  const length = r.read(6)
  if (length > MAX_NAME) throw new Unreadable()
  let name = ''
  for (let at = 0; at < length; at++) {
    const symbol = r.read(6)
    name += symbol === ESCAPE_SYMBOL ? String.fromCharCode(r.read(16)) : NAME_ALPHABET.charAt(symbol)
  }
  return name
}

// ---------------------------------------------------------------- the values

/** What "as the method says" means for a cost's pocket. */
function assignedByMethod(permitted: PermittedMethod): AssignedPocket {
  if (permitted === 'cash' || permitted === 'card' || permitted === 'bank') return permitted
  return 'unassigned'
}

function writeFact(w: Writer, fact: ReportedFact, first: LocalDate): void {
  w.flag(fact.reported)
  writeDateValue(w, fact.on, first)
}

function readFact(r: Reader, first: LocalDate): ReportedFact {
  const reported = r.flag()
  return { reported, on: readDateValue(r, first) }
}

function writeIncome(w: Writer, income: IncomeExpectation, first: LocalDate): void {
  writeAmount(w, income.amount)
  writeDateValue(w, income.expectedOn, first)
  writeDateValue(w, income.usableOn, first)
  writeEnum(w, PAY_METHODS, income.method, 3)
  writeEnum(w, TRIS, income.confirmed, 2)
  writeEnum(w, SOURCES, income.source ?? null, 3)
  writeEnum(w, REPEATS, income.repeats ?? null, 3)
}

function readIncome(r: Reader, first: LocalDate): IncomeExpectation {
  const amount = readAmount(r)
  const expectedOn = readDateValue(r, first)
  const usableOn = readDateValue(r, first)
  const method = readEnum(r, PAY_METHODS, 3)
  const confirmed = readEnum(r, TRIS, 2)
  const source = readEnum(r, SOURCES, 3)
  const repeats = readEnum(r, REPEATS, 3)
  return {
    amount,
    expectedOn,
    usableOn,
    method,
    confirmed,
    ...(source === null ? {} : { source }),
    ...(repeats === null ? {} : { repeats }),
  }
}

function writeSchedule(w: Writer, schedule: ReturnSchedule, first: LocalDate): void {
  switch (schedule.kind) {
    case 'once':
      w.write(0, 2)
      writeDay(w, schedule.on, first)
      return
    case 'noDate':
      w.write(1, 2)
      return
    case 'daily': {
      w.write(2, 2)
      const wholePlan = schedule.first === first && schedule.last.kind === 'planEnd'
      w.flag(wholePlan)
      if (wholePlan) return
      writeDay(w, schedule.first, first)
      w.flag(schedule.last.kind === 'date')
      if (schedule.last.kind === 'date') writeDay(w, schedule.last.date, first)
      return
    }
    case 'monthly': {
      w.write(3, 2)
      writeDay(w, schedule.first, first)
      w.flag(schedule.last !== undefined)
      if (schedule.last !== undefined) writeDay(w, schedule.last, first)
      const day = schedule.dayOfMonth
      w.flag(day !== undefined)
      if (day !== undefined) {
        if (!Number.isInteger(day) || day < 1 || day > 31) throw new Cannot('tooBig')
        w.write(day, 5)
      }
      return
    }
    default:
      return assertNever(schedule)
  }
}

function readSchedule(r: Reader, first: LocalDate): ReturnSchedule {
  const kind = r.read(2)
  if (kind === 0) return { kind: 'once', on: readDay(r, first) }
  if (kind === 1) return { kind: 'noDate' }
  if (kind === 2) {
    if (r.flag()) return { kind: 'daily', first, last: { kind: 'planEnd' } }
    const start = readDay(r, first)
    return r.flag()
      ? { kind: 'daily', first: start, last: { kind: 'date', date: readDay(r, first) } }
      : { kind: 'daily', first: start, last: { kind: 'planEnd' } }
  }
  const start = readDay(r, first)
  const last = r.flag() ? readDay(r, first) : undefined
  const dayOfMonth = r.flag() ? r.read(5) : undefined
  return {
    kind: 'monthly',
    first: start,
    ...(last === undefined ? {} : { last }),
    ...(dayOfMonth === undefined ? {} : { dayOfMonth }),
  }
}

function writeCost(w: Writer, cost: ReturnCost, first: LocalDate): void {
  writeName(w, cost.label)
  writeAmount(w, cost.amount)
  writeSchedule(w, cost.schedule, first)
  writeEnum(w, PERMITTED, cost.permitted, 3)
  const byMethod = cost.assigned === assignedByMethod(cost.permitted)
  w.flag(byMethod)
  if (!byMethod) writeEnum(w, ASSIGNED, cost.assigned, 2)
  writeEnum(w, COST_KINDS, cost.kind, 3)
  writeEnum(w, ISSUERS, cost.issuer, 2)
  const owed = cost.stillOwed ?? []
  writeCount(w, owed.length)
  for (const entry of owed) {
    writeDay(w, entry.date, first)
    writeDay(w, entry.on, first)
  }
}

function readCost(r: Reader, first: LocalDate, line: number): ReturnCost {
  const label = readName(r)
  const amount = readAmount(r)
  const schedule = readSchedule(r, first)
  const permitted = readEnum(r, PERMITTED, 3)
  const assigned = r.flag() ? assignedByMethod(permitted) : readEnum(r, ASSIGNED, 2)
  const kind = readEnum(r, COST_KINDS, 3)
  const issuer = readEnum(r, ISSUERS, 2)
  const count = readCount(r)
  const owed: StillOwed[] = []
  for (let at = 0; at < count; at++) owed.push({ date: readDay(r, first), on: readDay(r, first) })
  return {
    line,
    label,
    amount,
    schedule,
    permitted,
    assigned,
    kind,
    issuer,
    ...(owed.length === 0 ? {} : { stillOwed: owed }),
  }
}

function writeRequest(w: Writer, request: ReturnTimingRequest, first: LocalDate): void {
  if (!Number.isInteger(request.line) || request.line < 0 || request.line > 127) throw new Cannot('tooBig')
  w.write(request.line, 7)
  writeEnum(w, STATUSES, request.status, 3)
  writeCount(w, request.proposed.length)
  for (const installment of request.proposed) {
    writeDay(w, installment.on, first)
    writeCents(w, installment.cents)
  }
  writeCount(w, request.inEffect.length)
  for (const installment of request.inEffect) {
    writeDay(w, installment.on, first)
    writeCents(w, installment.cents)
    w.flag(installment.paid)
  }
}

function readRequest(r: Reader, first: LocalDate): ReturnTimingRequest {
  const line = r.read(7)
  const status = readEnum(r, STATUSES, 3)
  const proposed: Installment[] = []
  const proposedCount = readCount(r)
  for (let at = 0; at < proposedCount; at++) proposed.push({ on: readDay(r, first), cents: readCents(r) })
  const inEffect: ReturnTimingRequest['inEffect'] = []
  const effectiveCount = readCount(r)
  for (let at = 0; at < effectiveCount; at++)
    inEffect.push({ on: readDay(r, first), cents: readCents(r), paid: r.flag() })
  return { line, status, proposed, inEffect }
}

function writeAction(w: Writer, action: ReturnAction, first: LocalDate): void {
  writeEnum(w, SUBJECTS, action.subject, 1)
  writeEnum(w, RESUME_ROUTE_IDS, action.routeId, 2)
  writeEnum(w, RESUME_CHANNEL_IDS, action.channel, 3)
  writeFact(w, action.started, first)
  writeFact(w, action.submitted, first)
  w.flag(action.evidenceHeld)
  writeFact(w, action.verificationRequested, first)
  writeFact(w, action.response, first)
  writeEnum(w, RESPONSE_KINDS, action.responseKind ?? null, 2)
  writeEnum(w, TRIS, action.issued, 2)
  writeEnum(w, TRIS, action.usable, 2)
  writeEnum(w, ACTION_ACCESS, action.access, 2)
}

function readAction(r: Reader, first: LocalDate, line: number): ReturnAction {
  const subject = readEnum(r, SUBJECTS, 1)
  const routeId = readEnum(r, RESUME_ROUTE_IDS, 2)
  const channel = readEnum(r, RESUME_CHANNEL_IDS, 3)
  const started = readFact(r, first)
  const submitted = readFact(r, first)
  const evidenceHeld = r.flag()
  const verificationRequested = readFact(r, first)
  const response = readFact(r, first)
  const responseKind = readEnum(r, RESPONSE_KINDS, 2)
  const issued = readEnum(r, TRIS, 2)
  const usable = readEnum(r, TRIS, 2)
  const access = readEnum(r, ACTION_ACCESS, 2)
  return {
    line,
    subject,
    routeId,
    channel,
    started,
    submitted,
    evidenceHeld,
    verificationRequested,
    response,
    ...(responseKind === null ? {} : { responseKind }),
    issued,
    usable,
    access,
  }
}

function writeBank(w: Writer, bank: BankFunds | undefined): void {
  for (const name of ['checking', 'savings'] as const) {
    const account = bank?.[name]
    w.flag(account !== undefined)
    if (account === undefined) continue
    writeAmount(w, account.amount)
    w.flag(account.counted)
  }
}

function readBank(r: Reader): BankFunds | undefined {
  const bank: BankFunds = {}
  for (const name of ['checking', 'savings'] as const) {
    if (!r.flag()) continue
    const amount = readAmount(r)
    const account: BankAccount = { amount, counted: r.flag() }
    bank[name] = account
  }
  return bank.checking === undefined && bank.savings === undefined ? undefined : bank
}

function writeValues(w: Writer, values: ReturnValues, fictional: ExampleId | null): void {
  writeEnum(w, FICTIONAL, fictional, 2)
  const first = values.planStart
  w.write(longDay(first), 13)
  if (!Number.isInteger(values.planLength) || values.planLength < 1 || values.planLength > 256)
    throw new Cannot('tooBig')
  w.write(values.planLength - 1, 8)
  writeDay(w, values.countedOn, first)
  writeAmount(w, values.cash)
  writeAmount(w, values.card)
  if (values.card.kind === 'notApplicable') {
    if (values.cardAccess !== null) throw new Cannot('unknownId')
  } else {
    writeEnum(w, CARD_ACCESS, values.cardAccess, 2)
  }
  writeBank(w, values.bank)
  writeCount(w, values.withdrawals.length)
  for (const withdrawal of values.withdrawals) {
    writeDay(w, withdrawal.on, first)
    writeCents(w, withdrawal.cashReceived)
    writeAmount(w, withdrawal.fee)
  }
  const incomes = values.income === null ? [] : [values.income, ...(values.moreIncome ?? [])]
  writeCount(w, incomes.length)
  for (const income of incomes) writeIncome(w, income, first)
  writeCount(w, values.costs.length)
  for (const cost of values.costs) writeCost(w, cost, first)
  const requests = values.timingRequests ?? []
  writeCount(w, requests.length)
  for (const request of requests) writeRequest(w, request, first)
  const actions = values.actionSummaries ?? []
  writeCount(w, actions.length)
  for (const action of actions) writeAction(w, action, first)
}

function readValues(r: Reader): { values: ReturnValues; fictional: ExampleId | null } {
  const fictional = readEnum(r, FICTIONAL, 2)
  const planStart = addDays(EPOCH, r.read(13))
  const planLength = r.read(8) + 1
  const countedOn = readDay(r, planStart)
  const cash = readAmount(r)
  const card = readAmount(r)
  const cardAccess = card.kind === 'notApplicable' ? null : readEnum(r, CARD_ACCESS, 2)
  const bank = readBank(r)
  const withdrawals: ReturnWithdrawal[] = []
  const withdrawalCount = readCount(r)
  for (let at = 0; at < withdrawalCount; at++)
    withdrawals.push({ on: readDay(r, planStart), cashReceived: readCents(r), fee: readAmount(r) })
  const incomes: IncomeExpectation[] = []
  const incomeCount = readCount(r)
  for (let at = 0; at < incomeCount; at++) incomes.push(readIncome(r, planStart))
  const costs: ReturnCost[] = []
  const costCount = readCount(r)
  for (let at = 0; at < costCount; at++) costs.push(readCost(r, planStart, 9 + at))
  const requests: ReturnTimingRequest[] = []
  const requestCount = readCount(r)
  for (let at = 0; at < requestCount; at++) requests.push(readRequest(r, planStart))
  const base: ReturnValues = {
    planStart,
    planLength,
    countedOn,
    countedTime: null,
    cash,
    card,
    cardAccess,
    withdrawals,
    income: incomes[0] ?? null,
    ...(incomes.length > 1 ? { moreIncome: incomes.slice(1) } : {}),
    costs,
    ...(requests.length > 0 ? { timingRequests: requests } : {}),
    ...(bank === undefined ? {} : { bank }),
  }
  const actionCount = readCount(r)
  const actions: ReturnAction[] = []
  const firstLine = returnLineNumbers(base).next
  for (let at = 0; at < actionCount; at++) actions.push(readAction(r, planStart, firstLine + at))
  const values = actions.length > 0 ? { ...base, actionSummaries: actions } : base
  // What is left is padding: fewer than a line of data bits, and every one zero.
  if (r.rest >= 30) throw new Unreadable()
  while (r.rest > 0) if (r.read(1) !== 0) throw new Unreadable()
  return { values, fictional }
}

// ---------------------------------------------------------------- the frame: words, lines and the check

/** The number of a word on the list, or null when it is not one. */
export function resumeWordNumber(word: string): number | null {
  return RESUME_WORD_NUMBER.get(word) ?? null
}

export function resumeWord(number: number): string {
  return RESUME_WORDS[number] ?? ''
}

/** The check word of line `line` (counting from 1) of a code of `lines` lines. */
export function checkWordOf(data: readonly [number, number, number], line: number, lines: number): number {
  const sum =
    data[0] * DATA_WEIGHTS[0] +
    data[1] * DATA_WEIGHTS[1] +
    data[2] * DATA_WEIGHTS[2] +
    line * LINE_WEIGHT +
    (line >= 2 ? lines * COUNT_WEIGHT : 0)
  return sum % 1024
}

/** True when the four numbers at line `line` (from 1) of `numbers` are a line that checks. The numbers must reach that line. */
export function lineChecks(numbers: readonly number[], line: number, lines: number): boolean {
  const at = (line - 1) * WORDS_PER_LINE
  const [a, b, c, check] = numbers.slice(at, at + WORDS_PER_LINE)
  if (a === undefined || b === undefined || c === undefined || check === undefined) return false
  return checkWordOf([a, b, c], line, lines) === check
}

/** The version and the number of lines in word 1. */
export function headerOf(word: number): { version: number; lines: number } {
  return { version: Math.floor(word / 64), lines: word % 64 }
}

/** The words of the lines, four to a line. */
export function resumeLines(words: readonly string[]): string[][] {
  const lines: string[][] = []
  for (let at = 0; at < words.length; at += WORDS_PER_LINE) lines.push(words.slice(at, at + WORDS_PER_LINE))
  return lines
}

/** The data bits of all the lines, most significant bit first: word 1's header, then the mark, the values and the zero
 *  padding. The length is a whole number of lines of 30 bits. */
export function resumeStream(words: readonly string[]): number[] {
  const stream = new Writer()
  for (let line = 0; line * WORDS_PER_LINE < words.length; line++) {
    for (let place = 0; place < 3; place++)
      stream.write(resumeWordNumber(words[line * WORDS_PER_LINE + place] ?? '') ?? 0, 10)
  }
  return stream.bits
}

/** The words of a stream of data bits (a whole number of lines of 30 bits, header included), with each line's check word. */
export function wordsOfStream(stream: readonly number[]): string[] {
  const lines = stream.length / 30
  const numbers: number[] = []
  for (let line = 1; line <= lines; line++) {
    const data: number[] = []
    for (let place = 0; place < 3; place++) data.push(new Reader(stream, ((line - 1) * 3 + place) * 10).read(10))
    const [a = 0, b = 0, c = 0] = data
    numbers.push(a, b, c, checkWordOf([a, b, c], line, lines))
  }
  return numbers.map(resumeWord)
}

/** The bits after word 1's header that the values come to (the fictional mark and the values), or null when they cannot be coded. */
export function resumeBody(values: ReturnValues, fictional: ExampleId | null): number[] | null {
  try {
    const body = new Writer()
    writeValues(body, values, fictional)
    return body.bits
  } catch (error) {
    if (error instanceof Cannot) return null
    throw error
  }
}

/** Makes the code of the values, or says why it cannot be made. `fictional` is the example the numbers belong to, if any. */
export function encodeResume(values: ReturnValues, fictional: ExampleId | null): ResumeCode {
  try {
    const body = new Writer()
    writeValues(body, values, fictional)
    const lines = Math.ceil((10 + body.bits.length) / 30)
    if (lines > MAX_RESUME_LINES) return { ok: false, reason: 'tooBig' }
    const stream = new Writer()
    stream.write(RESUME_VERSION, 4)
    stream.write(lines, 6)
    stream.bits.push(...body.bits)
    while (stream.bits.length < lines * 30) stream.bits.push(0)
    const words = wordsOfStream(stream.bits)
    return { ok: true, words, lines: resumeLines(words) }
  } catch (error) {
    if (error instanceof Cannot) return { ok: false, reason: error.reason }
    throw error
  }
}

/** What a list of word numbers is, judged in this order: a short first line, a first line that does not check, the
 *  version, the number of lines against the words, each line, then the numbers inside. A later version may have another
 *  structure, so nothing past the version is judged for one. Every number must be on the list. */
export type Judgement =
  | { kind: 'short'; have: number }
  | { kind: 'firstLine' }
  | { kind: 'earlier' }
  | { kind: 'later' }
  /** Every line matches and the numbers cannot be read. Also a code that says it has no lines. */
  | { kind: 'unreadable' }
  | { kind: 'more'; total: number }
  /** `have` is the number of lines typed, a short last line counted. `from` is the first line to look at. */
  | { kind: 'fewer'; total: number; have: number; from: number }
  | { kind: 'shortLine'; line: number; have: number }
  | { kind: 'lines'; bad: number[] }
  | { kind: 'read'; values: ReturnValues; fictional: ExampleId | null }

export function judgeNumbers(numbers: readonly number[]): Judgement {
  const total = numbers.length
  if (total < WORDS_PER_LINE) return { kind: 'short', have: total }
  const { version, lines } = headerOf(numbers[0] ?? 0)
  if (!lineChecks(numbers, 1, lines)) return { kind: 'firstLine' }
  if (version < RESUME_VERSION) return { kind: 'earlier' }
  if (version > RESUME_VERSION) return { kind: 'later' }
  if (lines === 0) return { kind: 'unreadable' }
  const expected = lines * WORDS_PER_LINE
  if (total > expected) return { kind: 'more', total: lines }
  const whole = Math.floor(total / WORDS_PER_LINE)
  const bad: number[] = []
  for (let line = 1; line <= whole; line++) if (!lineChecks(numbers, line, lines)) bad.push(line)
  if (total < expected) {
    if (total % WORDS_PER_LINE !== 0 && bad.length === 0)
      return { kind: 'shortLine', line: whole + 1, have: total % WORDS_PER_LINE }
    return { kind: 'fewer', total: lines, have: Math.ceil(total / WORDS_PER_LINE), from: bad[0] ?? whole + 1 }
  }
  if (bad.length > 0) return { kind: 'lines', bad }
  const stream = new Writer()
  for (let line = 1; line <= lines; line++) {
    for (let place = 0; place < 3; place++) stream.write(numbers[(line - 1) * WORDS_PER_LINE + place] ?? 0, 10)
  }
  try {
    return { kind: 'read', ...readValues(new Reader(stream.bits, 10)) }
  } catch (error) {
    if (error instanceof Unreadable) return { kind: 'unreadable' }
    throw error
  }
}

export type ResumeRead =
  | { ok: true; values: ReturnValues; fictional: ExampleId | null }
  | { ok: false; reason: Exclude<Judgement['kind'], 'read'> | 'unlisted' }

/** Reads a code from its words, each lower case. */
export function decodeResume(words: readonly string[]): ResumeRead {
  const numbers: number[] = []
  for (const word of words) {
    const number = resumeWordNumber(word)
    if (number === null) return { ok: false, reason: 'unlisted' }
    numbers.push(number)
  }
  const judged = judgeNumbers(numbers)
  if (judged.kind === 'read') return { ok: true, values: judged.values, fictional: judged.fictional }
  return { ok: false, reason: judged.kind }
}
