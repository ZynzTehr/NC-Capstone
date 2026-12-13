// src/packages/domain/resume-code.ts
// The resume code (ticket 60): the paper's return values as words from one fixed list of 1,024, six to a line. The last word
// of each line checks that line. FROZEN from the first printed sheet: the structure below, the tables and the weights are
// version 1, and a change to any of them is a new version and a new ticket. (The first, 36-word form of version 1 was never
// deployed. The owner chose this shorter form on 2026-12-07, and it replaced that one: no reader of the older form is kept.)
//
// A code is D data words (10 bits each) in lines of five data words, and one check word closes each line, so a line is six
// words. The last line holds the rest and may be shorter, 1 to 5 data words. The data bits run on across the data words of all
// the lines, most significant bit first:
//   word 1:   version (4 bits) and D (6 bits). D of 63 means "63 or more": the next 8 bits are D - 63.
//   then:     the fictional mark (4 bits: 0 none, 1 to 8 the example people), the values (see `writeValues`), then zero bits to the end of the data words.
// D is the fewest data words that hold the bits, and never less than 5, so the first line is always whole and word 1 never
// changes what the first line is. The padding is fewer than 10 bits and every one is zero when read.
// The check word of line k is (3a + 5b + 7c + 9d + 11e + 9k, plus 13D for lines 2 and on) mod 1024 over the line's data words.
// Every weight is odd, so a change to any single word of a line changes the sum by an odd weight times a non-zero
// difference, which is never 0 mod 1024. Line 1 has no term for D because D is inside word 1 and a second change from the
// same word could cancel the first. Neighbouring weights differ by 2, so a swap of two neighbouring data words is missed only
// when the two differ by exactly 512 (1 time in 1,023 for distinct pairs). Swapping a line's last data word with its check
// word slips at 7/1,023 (~1 time in 146) on a 4-word last line, and 11 exact (D, k) geometries give Line 1 and Line k the
// same check offset (when 9*(k - 1) + 13*D == 0 mod 1024). A stronger check belongs to a future code version 2. Only a
// change to one word is guaranteed to be caught, and nothing on a screen or on paper should claim more than that. One
// string still does and waits for a ruling: R38 (code-words.ts) says that one word of the line is different.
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
/** The data words of a whole line, and its words with the check word. */
export const DATA_PER_LINE = 5
export const WORDS_PER_LINE = DATA_PER_LINE + 1
export const MAX_RESUME_LINES = 63

/** Why a code cannot be made. Nothing is rounded or left out to make one fit. */
export type ResumeFailure = 'dateOutOfRange' | 'tooBig' | 'unknownId'
export type ResumeCode = { ok: true; words: string[]; lines: string[][] } | { ok: false; reason: ResumeFailure }

// ---------------------------------------------------------------- the frozen tables

/** The fictional mark, 4 bits: 0 none, then the example people (slots 1 to 8 frozen, 9 John, 10 payday). 11 to 15 are not read. */
const FICTIONAL: readonly (ExampleId | null)[] = [
  null,
  'dana',
  'renee',
  'alma',
  'tomas',
  'wendell',
  'noor',
  'lena',
  'gus',
  'john',
  'payday',
]
const FICTIONAL_BITS = 4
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
const TRIS: readonly Tri[] = ['yes', 'no', 'unknown']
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

/** The frozen weights: the five data words of a line, the place of the line and the number of data words. All odd. */
const DATA_WEIGHTS = [3, 5, 7, 9, 11] as const
const LINE_WEIGHT = 9
const COUNT_WEIGHT = 13

const EPOCH: LocalDate = '2026-01-01'
const LONG_DAY_MAX = 8191 // 13 bits, to 2048-06-05
const MID_DAY_MAX = 255 // 8 bits
const MIN_NEAR_BITS = 4
const MAX_NAME = 60
const ESCAPE_SYMBOL = 63
const NAME_ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '
const MAX_VALUE_BITS = 31
const TYPED_NAME = 15
const USUAL_LENGTH = 14

/** What a cost's kind and issuer usually are for each preset name, parallel to RESUME_NAMES. A typed name is everyday and
 *  not applicable. A cost is "standard" when it has the usual pair, its pocket as the method says and nothing still owed.
 *  An issuer of null is not assumed, and a standard cost writes it (`writeIssuer`). That is "Credit card minimum", a name
 *  only the example's fixtures use, with the issuer `original`. Enter stores `unknown` for a card minimum unless the person
 *  picks an issuer, and the guided start's "Credit card bill" stores `unknown`, so `unknown` is the usual issuer there. */
const NAME_USUAL: readonly (readonly [CostKind, IssuerRelation | null])[] = [
  ['everyday', 'notApplicable'], // Food
  ['everyday', 'notApplicable'], // Bus
  ['everyday', 'notApplicable'], // Bus or transport
  ['everyday', 'notApplicable'], // Contact
  ['voluntaryHousehold', 'notApplicable'], // Family contribution
  ['everyday', 'notApplicable'], // Essentials
  ['currentCardMinimum', null], // Credit card minimum
  ['otherBill', 'notApplicable'], // Rent or housing
  ['everyday', 'notApplicable'], // Phone
  ['courtOrdered', 'notApplicable'], // Child support
  ['collector', 'notApplicable'], // Collection payment
  ['currentCardMinimum', 'unknown'], // Credit card bill
  ['otherBill', 'notApplicable'], // Release card fee
]
const LONG_PAID: readonly PermittedMethod[] = ['bank', 'otherOrBank', 'unknown']
const OTHER_METHODS: readonly PayMethod[] = ['cash', 'check', 'directDeposit', 'payCard', 'other']
/** The kinds of amount that have no number. */
const OTHER_AMOUNTS: readonly Exclude<Amount['kind'], 'known'>[] = ['unknown', 'notEntered', 'notApplicable']
const INCOME_SOURCES: readonly IncomeSource[] = ['job', 'socialSecurity', 'unemployment', 'other']
const INCOME_REPEATS: readonly PayRepeat[] = ['once', 'weekly', 'everyTwoWeeks', 'monthly']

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
  readonly sections: { name: string; at: number }[] = []
  write(value: number, width: number): void {
    for (let place = width - 1; place >= 0; place--) this.bits.push(Math.floor(value / 2 ** place) % 2)
  }
  flag(value: boolean): void {
    this.bits.push(value ? 1 : 0)
  }
  /** For the measurements only: where a group of fields starts. */
  section(name: string): void {
    this.sections.push({ name, at: this.bits.length })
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

/** The plan's first day and the width of a day near it. Both are known before the first day is written or read. */
type Ctx = { first: LocalDate; near: number }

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

/** A value that is the usual one takes one 0 bit; any other is a 1 and then its own bits. */
function writeOrUsual<T>(w: Writer, value: T, usual: T, writeOther: () => void): void {
  const isUsual = value === usual
  w.flag(!isUsual)
  if (!isUsual) writeOther()
}

// ---------------------------------------------------------------- numbers, days and lists

/** A whole number of 0 to 2^31 - 1: its width in 4 bits (15 means "15 or more", then 5 more bits), then the bits below
 *  its top bit, which is always 1. */
function writeNumber(w: Writer, value: number): void {
  const width = bitLength(value)
  if (width > MAX_VALUE_BITS) throw new Cannot('tooBig')
  if (width < 15) {
    w.write(width, 4)
  } else {
    w.write(15, 4)
    w.write(width, 5)
  }
  if (width > 1) w.write(value - 2 ** (width - 1), width - 1)
}

function readNumber(r: Reader): number {
  const first = r.read(4)
  const width = first < 15 ? first : r.read(5)
  if (first === 15 && width < 15) throw new Unreadable()
  if (width === 0) return 0
  if (width === 1) return 1
  return 2 ** (width - 1) + r.read(width - 1)
}

/** A whole number of cents: 1 bit for whole dollars or cents, then the number of dollars or cents. */
function writeCents(w: Writer, cents: number): void {
  if (!Number.isInteger(cents) || cents < 0) throw new Cannot('tooBig')
  const whole = cents % 100 === 0
  w.flag(!whole)
  writeNumber(w, whole ? cents / 100 : cents)
}

function readCents(r: Reader): number {
  const cents = r.flag()
  const value = readNumber(r)
  return cents ? value : value * 100
}

/** Known and whole dollars: 0. Known with cents: 10. The rest: 11 and 2 bits. */
function writeAmount(w: Writer, amount: Amount): void {
  if (amount.kind === 'known') {
    if (!Number.isInteger(amount.cents) || amount.cents < 0) throw new Cannot('tooBig')
    if (amount.cents % 100 === 0) {
      w.flag(false)
      writeNumber(w, amount.cents / 100)
      return
    }
    w.flag(true)
    w.flag(false)
    writeNumber(w, amount.cents)
    return
  }
  w.flag(true)
  w.flag(true)
  w.write(indexIn(OTHER_AMOUNTS, amount.kind), 2)
}

function readAmount(r: Reader): Amount {
  if (!r.flag()) return { kind: 'known', cents: readNumber(r) * 100 }
  if (!r.flag()) return { kind: 'known', cents: readNumber(r) }
  return { kind: entryOf(OTHER_AMOUNTS, r.read(2)) }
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

/** The count of costs: 4 bits, and 15 means "15 or more" with 8 more bits for the number past 15. */
function writeBigCount(w: Writer, count: number): void {
  if (count < 15) {
    w.write(count, 4)
    return
  }
  if (count - 15 > 255) throw new Cannot('tooBig')
  w.write(15, 4)
  w.write(count - 15, 8)
}

function readBigCount(r: Reader): number {
  const count = r.read(4)
  return count < 15 ? count : 15 + r.read(8)
}

function longDay(date: LocalDate): number {
  if (!isLocalDate(date)) throw new Cannot('dateOutOfRange')
  const days = daysBetween(EPOCH, date)
  if (days < 0 || days > LONG_DAY_MAX) throw new Cannot('dateOutOfRange')
  return days
}

/** A day. 0 and then `near` bits of days from the plan's first day (plans of up to 16 days or more, so every day of the plan);
 *  10 and then 8 bits of days from the first day; 11 and then 13 bits of days from 2026-01-01. */
function writeDay(w: Writer, date: LocalDate, c: Ctx): void {
  if (!isLocalDate(date)) throw new Cannot('dateOutOfRange')
  const offset = daysBetween(c.first, date)
  if (offset >= 0 && offset < 2 ** c.near) {
    w.flag(false)
    w.write(offset, c.near)
    return
  }
  if (offset >= 0 && offset <= MID_DAY_MAX) {
    w.write(2, 2)
    w.write(offset, 8)
    return
  }
  w.write(3, 2)
  w.write(longDay(date), 13)
}

function readDay(r: Reader, c: Ctx): LocalDate {
  if (!r.flag()) return addDays(c.first, r.read(c.near))
  return r.flag() ? addDays(EPOCH, r.read(13)) : addDays(c.first, r.read(8))
}

function writeDateValue(w: Writer, value: DateValue, c: Ctx): void {
  w.flag(value.kind === 'known')
  if (value.kind === 'known') writeDay(w, value.date, c)
}

function readDateValue(r: Reader, c: Ctx): DateValue {
  return r.flag() ? { kind: 'known', date: readDay(r, c) } : { kind: 'unknown' }
}

/** A preset name is its 4-bit number. A typed name is 15, its length and its letters. */
function writeName(w: Writer, name: string): void {
  const preset = RESUME_NAMES.indexOf(name)
  if (preset >= 0) {
    w.write(preset, 4)
    return
  }
  if (name.length > MAX_NAME) throw new Cannot('tooBig')
  w.write(TYPED_NAME, 4)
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
  const code = r.read(4)
  if (code !== TYPED_NAME) return entryOf(RESUME_NAMES, code)
  const length = r.read(6)
  if (length > MAX_NAME) throw new Unreadable()
  let name = ''
  for (let at = 0; at < length; at++) {
    const symbol = r.read(6)
    name += symbol === ESCAPE_SYMBOL ? String.fromCharCode(r.read(16)) : NAME_ALPHABET.charAt(symbol)
  }
  return name
}

function dayOfMonthOf(date: LocalDate): number {
  return Number(date.slice(8, 10))
}

// ---------------------------------------------------------------- the values

/** What "as the method says" means for a cost's pocket. */
function assignedByMethod(permitted: PermittedMethod): AssignedPocket {
  if (permitted === 'cash' || permitted === 'card' || permitted === 'bank') return permitted
  return 'unassigned'
}

function writeFact(w: Writer, fact: ReportedFact, c: Ctx): void {
  w.flag(fact.reported)
  writeDateValue(w, fact.on, c)
}

function readFact(r: Reader, c: Ctx): ReportedFact {
  const reported = r.flag()
  return { reported, on: readDateValue(r, c) }
}

/** Not given: 0. Given: 1 and 2 bits. */
function writeOptional<T>(w: Writer, table: readonly T[], value: T | null): void {
  w.flag(value !== null)
  if (value !== null) writeEnum(w, table, value, 2)
}

function readOptional<T>(r: Reader, table: readonly T[]): T | null {
  return r.flag() ? readEnum(r, table, 2) : null
}

function writeIncome(w: Writer, income: IncomeExpectation, c: Ctx): void {
  writeAmount(w, income.amount)
  writeDateValue(w, income.expectedOn, c)
  writeDateValue(w, income.usableOn, c)
  writeOrUsual(w, income.method, 'unknown', () => writeEnum(w, OTHER_METHODS, income.method, 3))
  writeOrUsual(w, income.confirmed, 'unknown', () => w.flag(income.confirmed === 'no'))
  writeOptional(w, INCOME_SOURCES, income.source ?? null)
  writeOptional(w, INCOME_REPEATS, income.repeats ?? null)
}

function readIncome(r: Reader, c: Ctx): IncomeExpectation {
  const amount = readAmount(r)
  const expectedOn = readDateValue(r, c)
  const usableOn = readDateValue(r, c)
  const method: PayMethod = r.flag() ? readEnum(r, OTHER_METHODS, 3) : 'unknown'
  const confirmed: Tri = r.flag() ? (r.flag() ? 'no' : 'yes') : 'unknown'
  const source = readOptional(r, INCOME_SOURCES)
  const repeats = readOptional(r, INCOME_REPEATS)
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

/** Daily for the whole plan: 0. Once: 10 and the day. The rest: 11 and 2 bits (no date, daily from a day, monthly). */
function writeSchedule(w: Writer, schedule: ReturnSchedule, c: Ctx): void {
  switch (schedule.kind) {
    case 'once':
      w.write(2, 2)
      writeDay(w, schedule.on, c)
      return
    case 'noDate':
      w.write(3, 2)
      w.write(0, 2)
      return
    case 'daily': {
      if (schedule.first === c.first && schedule.last.kind === 'planEnd') {
        w.flag(false)
        return
      }
      w.write(3, 2)
      w.write(1, 2)
      writeDay(w, schedule.first, c)
      w.flag(schedule.last.kind === 'date')
      if (schedule.last.kind === 'date') writeDay(w, schedule.last.date, c)
      return
    }
    case 'weekly': {
      w.write(3, 2)
      w.write(3, 2)
      writeDay(w, schedule.first, c)
      w.flag(schedule.last !== undefined)
      if (schedule.last !== undefined) writeDay(w, schedule.last, c)
      return
    }
    case 'monthly': {
      w.write(3, 2)
      w.write(2, 2)
      writeDay(w, schedule.first, c)
      w.flag(schedule.last !== undefined)
      if (schedule.last !== undefined) writeDay(w, schedule.last, c)
      const day = schedule.dayOfMonth
      if (day === undefined) {
        w.flag(false)
        return
      }
      if (!Number.isInteger(day) || day < 1 || day > 31) throw new Cannot('tooBig')
      w.flag(true)
      const same = day === dayOfMonthOf(schedule.first)
      w.flag(!same)
      if (!same) w.write(day, 5)
      return
    }
    default:
      return assertNever(schedule)
  }
}

function readSchedule(r: Reader, c: Ctx): ReturnSchedule {
  if (!r.flag()) return { kind: 'daily', first: c.first, last: { kind: 'planEnd' } }
  if (!r.flag()) return { kind: 'once', on: readDay(r, c) }
  const kind = r.read(2)
  if (kind === 0) return { kind: 'noDate' }
  if (kind === 1) {
    const start = readDay(r, c)
    return r.flag()
      ? { kind: 'daily', first: start, last: { kind: 'date', date: readDay(r, c) } }
      : { kind: 'daily', first: start, last: { kind: 'planEnd' } }
  }
  if (kind === 3) {
    const start = readDay(r, c)
    const last = r.flag() ? readDay(r, c) : undefined
    return { kind: 'weekly', first: start, ...(last === undefined ? {} : { last }) }
  }
  const start = readDay(r, c)
  const last = r.flag() ? readDay(r, c) : undefined
  const dayOfMonth = r.flag() ? (r.flag() ? r.read(5) : dayOfMonthOf(start)) : undefined
  if (dayOfMonth === 0) throw new Unreadable()
  return {
    kind: 'monthly',
    first: start,
    ...(last === undefined ? {} : { last }),
    ...(dayOfMonth === undefined ? {} : { dayOfMonth }),
  }
}

/** Cash: 0. Either: 10. Card: 110. Bank, other or bank, unknown: 111 and 2 bits. */
function writePaidBy(w: Writer, permitted: PermittedMethod): void {
  if (permitted === 'cash') return w.flag(false)
  w.flag(true)
  if (permitted === 'either') return w.flag(false)
  w.flag(true)
  if (permitted === 'card') return w.flag(false)
  w.flag(true)
  writeEnum(w, LONG_PAID, permitted, 2)
}

function readPaidBy(r: Reader): PermittedMethod {
  if (!r.flag()) return 'cash'
  if (!r.flag()) return 'either'
  if (!r.flag()) return 'card'
  return readEnum(r, LONG_PAID, 2)
}

function usualOf(name: string): readonly [CostKind, IssuerRelation | null] {
  const preset = RESUME_NAMES.indexOf(name)
  return NAME_USUAL[preset] ?? ['everyday', 'notApplicable']
}

/** The issuers of a card minimum, which is the only kind of cost that has one. */
const CARD_ISSUERS: readonly IssuerRelation[] = ['unknown', 'original', 'other']

/** Unknown: 0. Original: 10. Other: 11. */
function writeIssuer(w: Writer, issuer: IssuerRelation): void {
  w.flag(issuer !== 'unknown')
  if (issuer !== 'unknown') w.flag(issuer === 'other')
}

function readIssuer(r: Reader): IssuerRelation {
  if (!r.flag()) return 'unknown'
  return r.flag() ? 'other' : 'original'
}

function writeCost(w: Writer, cost: ReturnCost, c: Ctx): void {
  writeName(w, cost.label)
  writeAmount(w, cost.amount)
  writeSchedule(w, cost.schedule, c)
  writePaidBy(w, cost.permitted)
  const owed = cost.stillOwed ?? []
  const [kind, issuer] = usualOf(cost.label)
  const byMethod = cost.assigned === assignedByMethod(cost.permitted)
  const issuerFits = issuer === null ? CARD_ISSUERS.includes(cost.issuer) : cost.issuer === issuer
  const standard = byMethod && cost.kind === kind && issuerFits && owed.length === 0
  w.flag(standard)
  if (standard) {
    if (issuer === null) writeIssuer(w, cost.issuer)
    return
  }
  w.flag(byMethod)
  if (!byMethod) writeEnum(w, ASSIGNED, cost.assigned, 2)
  writeEnum(w, COST_KINDS, cost.kind, 3)
  writeEnum(w, ISSUERS, cost.issuer, 2)
  writeCount(w, owed.length)
  for (const entry of owed) {
    writeDay(w, entry.date, c)
    writeDay(w, entry.on, c)
  }
}

function readCost(r: Reader, c: Ctx, line: number): ReturnCost {
  const label = readName(r)
  const amount = readAmount(r)
  const schedule = readSchedule(r, c)
  const permitted = readPaidBy(r)
  if (r.flag()) {
    const [kind, usual] = usualOf(label)
    const issuer = usual ?? readIssuer(r)
    return { line, label, amount, schedule, permitted, assigned: assignedByMethod(permitted), kind, issuer }
  }
  const assigned = r.flag() ? assignedByMethod(permitted) : readEnum(r, ASSIGNED, 2)
  const kind = readEnum(r, COST_KINDS, 3)
  const issuer = readEnum(r, ISSUERS, 2)
  const count = readCount(r)
  const owed: StillOwed[] = []
  for (let at = 0; at < count; at++) owed.push({ date: readDay(r, c), on: readDay(r, c) })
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

function writeRequest(w: Writer, request: ReturnTimingRequest, c: Ctx): void {
  if (!Number.isInteger(request.line) || request.line < 0 || request.line > 127) throw new Cannot('tooBig')
  w.write(request.line, 7)
  writeEnum(w, STATUSES, request.status, 3)
  writeCount(w, request.proposed.length)
  for (const installment of request.proposed) {
    writeDay(w, installment.on, c)
    writeCents(w, installment.cents)
  }
  writeCount(w, request.inEffect.length)
  for (const installment of request.inEffect) {
    writeDay(w, installment.on, c)
    writeCents(w, installment.cents)
    w.flag(installment.paid)
  }
}

function readRequest(r: Reader, c: Ctx): ReturnTimingRequest {
  const line = r.read(7)
  const status = readEnum(r, STATUSES, 3)
  const proposed: Installment[] = []
  const proposedCount = readCount(r)
  for (let at = 0; at < proposedCount; at++) proposed.push({ on: readDay(r, c), cents: readCents(r) })
  const inEffect: ReturnTimingRequest['inEffect'] = []
  const effectiveCount = readCount(r)
  for (let at = 0; at < effectiveCount; at++) inEffect.push({ on: readDay(r, c), cents: readCents(r), paid: r.flag() })
  return { line, status, proposed, inEffect }
}

function writeAction(w: Writer, action: ReturnAction, c: Ctx): void {
  writeEnum(w, SUBJECTS, action.subject, 1)
  writeEnum(w, RESUME_ROUTE_IDS, action.routeId, 2)
  writeEnum(w, RESUME_CHANNEL_IDS, action.channel, 3)
  writeFact(w, action.started, c)
  writeFact(w, action.submitted, c)
  w.flag(action.evidenceHeld)
  writeFact(w, action.verificationRequested, c)
  writeFact(w, action.response, c)
  writeEnum(w, RESPONSE_KINDS, action.responseKind ?? null, 2)
  writeEnum(w, TRIS, action.issued, 2)
  writeEnum(w, TRIS, action.usable, 2)
  writeEnum(w, ACTION_ACCESS, action.access, 2)
}

function readAction(r: Reader, c: Ctx, line: number): ReturnAction {
  const subject = readEnum(r, SUBJECTS, 1)
  const routeId = readEnum(r, RESUME_ROUTE_IDS, 2)
  const channel = readEnum(r, RESUME_CHANNEL_IDS, 3)
  const started = readFact(r, c)
  const submitted = readFact(r, c)
  const evidenceHeld = r.flag()
  const verificationRequested = readFact(r, c)
  const response = readFact(r, c)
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

/** The width of a day near the first day: at least 4 bits (16 days), and the whole plan when it is longer. */
function nearBitsOf(planLength: number): number {
  return Math.max(MIN_NEAR_BITS, bitLength(planLength - 1))
}

function writeValues(w: Writer, values: ReturnValues, fictional: ExampleId | null): void {
  // Version 1 is frozen and has no slot for a card bill hardship request; refuse rather than drop it.
  if (values.hardshipRequest !== undefined) throw new Cannot('tooBig')
  w.section('mark')
  writeEnum(w, FICTIONAL, fictional, FICTIONAL_BITS)
  w.section('planStart+length')
  const first = values.planStart
  w.write(longDay(first), 13)
  if (!Number.isInteger(values.planLength) || values.planLength < 1 || values.planLength > 256)
    throw new Cannot('tooBig')
  const usualLength = values.planLength === USUAL_LENGTH
  w.flag(!usualLength)
  if (!usualLength) w.write(values.planLength - 1, 8)
  const c: Ctx = { first, near: nearBitsOf(values.planLength) }
  w.section('countedOn')
  const onFirst = values.countedOn === first
  w.flag(!onFirst)
  if (!onFirst) writeDay(w, values.countedOn, c)
  w.section('cash')
  writeAmount(w, values.cash)
  w.section('card')
  writeAmount(w, values.card)
  if (values.card.kind === 'notApplicable') {
    if (values.cardAccess !== null) throw new Cannot('unknownId')
  } else {
    writeEnum(w, CARD_ACCESS, values.cardAccess, 2)
  }
  w.section('incomes')
  const incomes = values.income === null ? [] : [values.income, ...(values.moreIncome ?? [])]
  writeCount(w, incomes.length)
  for (const income of incomes) writeIncome(w, income, c)
  w.section('costs')
  writeBigCount(w, values.costs.length)
  for (const cost of values.costs) writeCost(w, cost, c)
  w.section('extras')
  const requests = values.timingRequests ?? []
  const actions = values.actionSummaries ?? []
  const anyBank = values.bank?.checking !== undefined || values.bank?.savings !== undefined
  const extras = anyBank || values.withdrawals.length > 0 || requests.length > 0 || actions.length > 0
  w.flag(extras)
  if (!extras) return
  writeBank(w, values.bank)
  writeCount(w, values.withdrawals.length)
  for (const withdrawal of values.withdrawals) {
    writeDay(w, withdrawal.on, c)
    writeCents(w, withdrawal.cashReceived)
    writeAmount(w, withdrawal.fee)
  }
  writeCount(w, requests.length)
  for (const request of requests) writeRequest(w, request, c)
  writeCount(w, actions.length)
  for (const action of actions) writeAction(w, action, c)
}

/** What is left after the values is the zero padding: fewer than a data word of bits, and every one zero. */
function readValues(r: Reader): { values: ReturnValues; fictional: ExampleId | null } {
  const fictional = readEnum(r, FICTIONAL, FICTIONAL_BITS)
  const planStart = addDays(EPOCH, r.read(13))
  const planLength = r.flag() ? r.read(8) + 1 : USUAL_LENGTH
  const c: Ctx = { first: planStart, near: nearBitsOf(planLength) }
  const countedOn = r.flag() ? readDay(r, c) : planStart
  const cash = readAmount(r)
  const card = readAmount(r)
  const cardAccess = card.kind === 'notApplicable' ? null : readEnum(r, CARD_ACCESS, 2)
  const incomes: IncomeExpectation[] = []
  const incomeCount = readCount(r)
  for (let at = 0; at < incomeCount; at++) incomes.push(readIncome(r, c))
  const costs: ReturnCost[] = []
  const costCount = readBigCount(r)
  for (let at = 0; at < costCount; at++) costs.push(readCost(r, c, 9 + at))
  let bank: BankFunds | undefined
  const withdrawals: ReturnWithdrawal[] = []
  const requests: ReturnTimingRequest[] = []
  const actions: ReturnAction[] = []
  let actionCount = 0
  if (r.flag()) {
    bank = readBank(r)
    const withdrawalCount = readCount(r)
    for (let at = 0; at < withdrawalCount; at++)
      withdrawals.push({ on: readDay(r, c), cashReceived: readCents(r), fee: readAmount(r) })
    const requestCount = readCount(r)
    for (let at = 0; at < requestCount; at++) requests.push(readRequest(r, c))
    actionCount = readCount(r)
  }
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
  const firstLine = returnLineNumbers(base).next
  for (let at = 0; at < actionCount; at++) actions.push(readAction(r, c, firstLine + at))
  const values = actions.length > 0 ? { ...base, actionSummaries: actions } : base
  if (r.rest >= 10) throw new Unreadable()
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

/** The check word of line `line` (counting from 1) over the line's data words, in a code of `dataWords` data words. */
export function checkWordOf(data: readonly number[], line: number, dataWords: number): number {
  let sum = line * LINE_WEIGHT + (line >= 2 ? dataWords * COUNT_WEIGHT : 0)
  data.forEach((word, place) => {
    sum += word * (DATA_WEIGHTS[place] ?? 0)
  })
  return sum % 1024
}

/** True when line `line` (from 1) of `numbers`, which has `data` data words, is a line that checks, in a code of `dataWords`
 *  data words (0 for line 1, which has no term for it). The numbers must reach the line's check word. */
export function lineChecks(numbers: readonly number[], line: number, dataWords: number, data: number): boolean {
  const at = (line - 1) * WORDS_PER_LINE
  const own = numbers.slice(at, at + data)
  const check = numbers[at + data]
  if (own.length < data || check === undefined) return false
  return checkWordOf(own, line, dataWords) === check
}

/** The version and the data words in word 1. A count of 63 means "63 or more": see `dataWordsOf`. */
export function headerOf(word: number): { version: number; count: number } {
  return { version: Math.floor(word / 64), count: word % 64 }
}

/** The number of data words the first words of a code say it has: word 1's 6 bits, and the 8 bits of word 2 after them when
 *  word 1 says 63. */
export function dataWordsOf(numbers: readonly number[]): number {
  const { count } = headerOf(numbers[0] ?? 0)
  return count < 63 ? count : 63 + Math.floor((numbers[1] ?? 0) / 4)
}

/** The shape of a code of `dataWords` data words: its lines, and the data words and words of its last line. */
export function shapeOf(dataWords: number): { lines: number; lastData: number; lastWords: number } {
  const lines = Math.max(1, Math.ceil(dataWords / DATA_PER_LINE))
  const lastData = dataWords - (lines - 1) * DATA_PER_LINE
  return { lines, lastData, lastWords: lastData + 1 }
}

/** The words of the lines, six to a line, the last line holding the rest. */
export function resumeLines(words: readonly string[]): string[][] {
  const lines: string[][] = []
  for (let at = 0; at < words.length; at += WORDS_PER_LINE) lines.push(words.slice(at, at + WORDS_PER_LINE))
  return lines
}

/** The data bits of all the lines, most significant bit first: word 1's header, then the mark, the values and the zero
 *  padding. Only the data words are read, the check words are not. */
export function resumeStream(words: readonly string[]): number[] {
  const numbers = words.map((word) => resumeWordNumber(word) ?? 0)
  const stream = new Writer()
  const data = dataWordsOf(numbers)
  for (let place = 0; place < data; place++) {
    const line = Math.floor(place / DATA_PER_LINE)
    stream.write(numbers[line * WORDS_PER_LINE + (place % DATA_PER_LINE)] ?? 0, 10)
  }
  return stream.bits
}

/** The words of a stream of data bits (header included, a whole number of data words), with each line's check word. */
export function wordsOfStream(stream: readonly number[]): string[] {
  const data: number[] = []
  for (let at = 0; at < stream.length; at += 10) data.push(new Reader(stream, at).read(10))
  const { lines } = shapeOf(data.length)
  const numbers: number[] = []
  for (let line = 1; line <= lines; line++) {
    const own = data.slice((line - 1) * DATA_PER_LINE, line * DATA_PER_LINE)
    numbers.push(...own, checkWordOf(own, line, data.length))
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

/** The shape of the code of a body of `bodyBits` bits: the data words and the bits of the header (10, or 18 when the data
 *  words are 63 or more). */
export function frameOf(bodyBits: number): { data: number; header: number } {
  let header = 10
  let data = Math.max(DATA_PER_LINE, Math.ceil((header + bodyBits) / 10))
  if (data >= 63) {
    header = 18
    data = Math.max(63, Math.ceil((header + bodyBits) / 10))
  }
  return { data, header }
}

/** Makes the code of the values, or says why it cannot be made. `fictional` is the example the numbers belong to, if any. */
export function encodeResume(values: ReturnValues, fictional: ExampleId | null): ResumeCode {
  try {
    const body = new Writer()
    writeValues(body, values, fictional)
    const frame = frameOf(body.bits.length)
    if (shapeOf(frame.data).lines > MAX_RESUME_LINES || frame.data - 63 > 255) return { ok: false, reason: 'tooBig' }
    const stream = new Writer()
    stream.write(RESUME_VERSION, 4)
    stream.write(Math.min(frame.data, 63), 6)
    if (frame.header === 18) stream.write(frame.data - 63, 8)
    stream.bits.push(...body.bits)
    while (stream.bits.length < frame.data * 10) stream.bits.push(0)
    const words = wordsOfStream(stream.bits)
    return { ok: true, words, lines: resumeLines(words) }
  } catch (error) {
    if (error instanceof Cannot) return { ok: false, reason: error.reason }
    throw error
  }
}

// ---------------------------------------------------------------- the square's text (stage D)

const COMPACT_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUV'

/** The text a square holds: each word as two characters, its number on the list (0 to 1,023) as two base-32 digits from
 *  `0-9A-V`, with nothing between them. Capitals and digits only, so a square can hold it in its alphanumeric mode. It is the
 *  same code as the words, spelt shorter; it is never a web address. A word that is not on the list gives `00`, which a
 *  caller never passes: the words of a code made by `encodeResume` are all on it. */
export function compactOf(words: readonly string[]): string {
  return words
    .map((word) => {
      const number = resumeWordNumber(word) ?? 0
      return `${COMPACT_DIGITS[Math.floor(number / 32)] ?? '0'}${COMPACT_DIGITS[number % 32] ?? '0'}`
    })
    .join('')
}

/** The words of a compact text, or null when the text is not one: empty, an odd length, or any character outside `0-9A-V`.
 *  Nothing is trimmed or lower-cased: text from a square is read exactly, and a text that is anything else is not a code of this
 *  site. The words still have to pass `decodeResume`, which holds the checks. */
export function wordsOfCompact(text: string): string[] | null {
  if (text === '' || text.length % 2 !== 0 || text.length > MAX_RESUME_LINES * WORDS_PER_LINE * 2) return null
  const words: string[] = []
  for (let at = 0; at < text.length; at += 2) {
    const high = COMPACT_DIGITS.indexOf(text.charAt(at))
    const low = COMPACT_DIGITS.indexOf(text.charAt(at + 1))
    if (high < 0 || low < 0) return null
    words.push(resumeWord(high * 32 + low))
  }
  return words
}

/** What a list of word numbers is, judged in this order: a short first line, a first line that does not check, the
 *  version, the number of lines against the words, each line, then the numbers inside. A later version may have another
 *  structure, so nothing past the version is judged for one. Every number must be on the list. */
export type Judgement =
  /** Fewer than the six words of line 1. */
  | { kind: 'short'; have: number }
  | { kind: 'firstLine' }
  | { kind: 'earlier' }
  | { kind: 'later' }
  /** Every line matches and the numbers cannot be read. Also a code that says it has too few data words for a line. */
  | { kind: 'unreadable' }
  | { kind: 'more'; total: number }
  /** `have` is the number of lines typed, a short last line counted. `from` is the first line to look at. */
  | { kind: 'fewer'; total: number; have: number; from: number }
  /** Line `line` is not finished: it has `have` of the `need` words that line has. */
  | { kind: 'shortLine'; line: number; have: number; need: number }
  | { kind: 'lines'; bad: number[] }
  | { kind: 'read'; values: ReturnValues; fictional: ExampleId | null }

export function judgeNumbers(numbers: readonly number[]): Judgement {
  const total = numbers.length
  const { version, count } = headerOf(numbers[0] ?? 0)
  if (total < WORDS_PER_LINE) return { kind: 'short', have: total }
  if (!lineChecks(numbers, 1, 0, DATA_PER_LINE)) return { kind: 'firstLine' }
  if (version < RESUME_VERSION) return { kind: 'earlier' }
  if (version > RESUME_VERSION) return { kind: 'later' }
  if (count < DATA_PER_LINE) return { kind: 'unreadable' }
  const data = dataWordsOf(numbers)
  const { lines, lastData } = shapeOf(data)
  if (lines > MAX_RESUME_LINES) return { kind: 'unreadable' }
  const dataOf = (line: number): number => (line < lines ? DATA_PER_LINE : lastData)
  const start = (line: number): number => (line - 1) * WORDS_PER_LINE
  const expected = start(lines) + dataOf(lines) + 1
  if (total > expected) return { kind: 'more', total: lines }
  let whole = 0
  const bad: number[] = []
  for (let line = 1; line <= lines; line++) {
    if (start(line) + dataOf(line) + 1 > total) break
    whole = line
    if (!lineChecks(numbers, line, data, dataOf(line))) bad.push(line)
  }
  if (total < expected) {
    const partial = total - start(whole + 1)
    if (partial > 0 && bad.length === 0)
      return { kind: 'shortLine', line: whole + 1, have: partial, need: dataOf(whole + 1) + 1 }
    return { kind: 'fewer', total: lines, have: whole + (partial > 0 ? 1 : 0), from: bad[0] ?? whole + 1 }
  }
  if (bad.length > 0) return { kind: 'lines', bad }
  const stream = new Writer()
  for (let line = 1; line <= lines; line++) {
    for (let place = 0; place < dataOf(line); place++) stream.write(numbers[start(line) + place] ?? 0, 10)
  }
  try {
    return { kind: 'read', ...readValues(new Reader(stream.bits, count === 63 ? 18 : 10)) }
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
