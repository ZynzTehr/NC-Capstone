// src/ui/private-save/encrypted-plan.ts
// Single consent-gated encrypted browser storage adapter for personal devices (PRIVATE-SAVE.md).
// Zero side effects on import, startup, or shared mode. Bounded to PRIVATE_PLAN_KEY with revocable capabilities.
import { isLocalDate } from '../../packages/domain/dates'
import { MAX_ACTIONS, MAX_CENTS, MAX_INCOMES, type LocalDate, type Session } from '../../packages/domain/types'

export const PRIVATE_PLAN_KEY = 'plan_vault_v1'
export const VAULT_VERSION = 1
export const PBKDF2_ITERATIONS = 600_000
export const MAX_RECORD_BYTES = 65_536
export const MIN_PASSPHRASE_LENGTH = 8

const SALT_BYTES = 16
const IV_BYTES = 12
const TAG_BITS = 128
const MIN_CIPHERTEXT_BYTES = 16
const MAX_PLAINTEXT_BYTES = 48_000
const AAD_TEXT = 'plan_vault_v1:1'

type CapKind = 'read' | 'write' | 'delete'
export type ReadCapability = { readonly kind: 'read'; readonly scope: 'own'; readonly token: symbol }
export type WriteCapability = { readonly kind: 'write'; readonly scope: 'own'; readonly token: symbol }
export type DeleteCapability = { readonly kind: 'delete'; readonly scope: 'own'; readonly token: symbol }
export type VaultCapability = ReadCapability | WriteCapability | DeleteCapability
export type VaultHandle = { readonly key: CryptoKey; readonly saltB64: string; readonly lastWrittenRaw: string }
export type EnvelopeStatus = 'valid' | 'unsupportedVersion' | 'oversized' | 'malformed'
type EnvelopeFailure = Exclude<EnvelopeStatus, 'valid'>

export type InspectResult =
  | { ok: true; exists: false }
  | { ok: true; exists: true; raw: string; status: EnvelopeStatus }
  | { ok: false; error: 'unauthorized' | 'storageDenied' }

export type SaveError =
  | 'unauthorized'
  | 'practiceBlocked'
  | 'noCrypto'
  | 'storageDenied'
  | 'quotaExceeded'
  | 'exists'
  | 'conflict'
  | 'malformed'

export type SaveResult = { ok: true; handle: VaultHandle } | { ok: false; error: SaveError }

export type UnlockError =
  | 'unauthorized'
  | 'noCrypto'
  | 'storageDenied'
  | 'notFound'
  | 'oversized'
  | 'unsupportedVersion'
  | 'malformed'
  | 'invalidAuth'

export type UnlockResult =
  | { ok: true; session: Session; savedOn: LocalDate; handle: VaultHandle }
  | { ok: false; error: UnlockError }

export type DeleteResult = { ok: true } | { ok: false; error: 'unauthorized' | 'storageDenied' }

let generationFloor = 0
const activeCaps = new Map<symbol, { kind: CapKind; generation: number }>()

function issueCap<K extends CapKind>(kind: K, generation: number): { kind: K; scope: 'own'; token: symbol } | null {
  if (!Number.isInteger(generation) || generation < generationFloor) return null
  const token = Symbol(kind)
  activeCaps.set(token, { kind, generation })
  return { kind, scope: 'own', token }
}

export const issueReadCapability = (p: {
  device: 'own'
  explicitLookup: boolean
  generation: number
}): ReadCapability | null => (p.device === 'own' && p.explicitLookup ? issueCap('read', p.generation) : null)

export const issueWriteCapability = (p: {
  device: 'own'
  consentChecked: boolean
  confirmed: boolean
  generation: number
}): WriteCapability | null =>
  p.device === 'own' && p.consentChecked && p.confirmed ? issueCap('write', p.generation) : null

export const issueDeleteCapability = (p: {
  device: 'own'
  explicitDelete: boolean
  generation: number
}): DeleteCapability | null => (p.device === 'own' && p.explicitDelete ? issueCap('delete', p.generation) : null)

export function revokeCapability(cap: VaultCapability | null): void {
  if (cap !== null) activeCaps.delete(cap.token)
}

export function invalidateThroughGeneration(nextFloor: number): void {
  if (!Number.isInteger(nextFloor)) return
  if (nextFloor > generationFloor) generationFloor = nextFloor
  for (const [token, entry] of activeCaps) {
    if (entry.generation < generationFloor) activeCaps.delete(token)
  }
}

export function advanceGeneration(): number {
  const next = generationFloor + 1
  invalidateThroughGeneration(next)
  return next
}

function isAuthorized(cap: VaultCapability | null | undefined, expected: CapKind): boolean {
  if (cap === null || cap === undefined || cap.kind !== expected || cap.scope !== 'own') return false
  const entry = activeCaps.get(cap.token)
  return entry !== undefined && entry.kind === expected && entry.generation >= generationFloor
}

export const hasCryptoSupport = (): boolean =>
  typeof crypto !== 'undefined' &&
  crypto !== null &&
  typeof crypto.subtle !== 'undefined' &&
  crypto.subtle !== null &&
  typeof crypto.getRandomValues === 'function'

function utf8Bytes(text: string): Uint8Array<ArrayBuffer> {
  const encoded = new TextEncoder().encode(text)
  const copy = new Uint8Array(encoded.byteLength)
  copy.set(encoded)
  return copy
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i += 0x4000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x4000))
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> | null {
  if (text.length === 0 || text.length % 4 === 1 || !/^[A-Za-z0-9_-]+$/.test(text)) return null
  const padded = text.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (text.length % 4)) % 4)
  try {
    const binary = atob(padded)
    const out = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i)
    return toBase64Url(out) === text ? out : null
  } catch {
    return null
  }
}

function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const name = 'name' in error && typeof error.name === 'string' ? error.name : ''
  const code = 'code' in error && typeof error.code === 'number' ? error.code : 0
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014
}

// Bounded browser storage calls (the sole place touching browser storage).
function readRaw(): { ok: true; raw: string | null } | { ok: false; error: 'storageDenied' } {
  try {
    return { ok: true, raw: localStorage.getItem(PRIVATE_PLAN_KEY) }
  } catch {
    return { ok: false, error: 'storageDenied' }
  }
}

function writeRaw(raw: string): { ok: true } | { ok: false; error: 'storageDenied' | 'quotaExceeded' } {
  try {
    localStorage.setItem(PRIVATE_PLAN_KEY, raw)
    return localStorage.getItem(PRIVATE_PLAN_KEY) === raw ? { ok: true } : { ok: false, error: 'storageDenied' }
  } catch (error) {
    return { ok: false, error: isQuotaError(error) ? 'quotaExceeded' : 'storageDenied' }
  }
}

function removeRaw(): { ok: true } | { ok: false; error: 'storageDenied' } {
  try {
    localStorage.removeItem(PRIVATE_PLAN_KEY)
    return localStorage.getItem(PRIVATE_PLAN_KEY) === null ? { ok: true } : { ok: false, error: 'storageDenied' }
  } catch {
    return { ok: false, error: 'storageDenied' }
  }
}

// ---- Compact prototype-safe schema validator (exact allowlist before encrypt & after decrypt)

type Schema =
  | 'b'
  | 'd'
  | 'n'
  | { l: string | number }
  | { i: [number, number] }
  | { s: [number, number, RegExp?] }
  | { e: string }
  | { a: [number, number, Schema] }
  | { o: Record<string, Schema>; q?: string }
  | { u: readonly Schema[] }

const plainRecord = (v: unknown): Record<string, unknown> | null => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null
  const proto: unknown = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null ? Object.fromEntries(Object.entries(v)) : null
}

function validate(v: unknown, s: Schema): boolean {
  if (s === 'b') return typeof v === 'boolean'
  if (s === 'd') return typeof v === 'string' && isLocalDate(v)
  if (s === 'n') return v === null
  if ('l' in s) return v === s.l
  if ('i' in s) return typeof v === 'number' && Number.isInteger(v) && v >= s.i[0] && v <= s.i[1]
  if ('s' in s) {
    return typeof v === 'string' && v.length >= s.s[0] && v.length <= s.s[1] && (s.s[2] === undefined || s.s[2].test(v))
  }
  if ('e' in s) return typeof v === 'string' && s.e.split('|').includes(v)
  if ('a' in s)
    return Array.isArray(v) && v.length >= s.a[0] && v.length <= s.a[1] && v.every((x) => validate(x, s.a[2]))
  if ('u' in s) return s.u.some((b) => validate(v, b))
  const rec = plainRecord(v)
  if (rec === null) return false
  const opt = s.q === undefined ? [] : s.q.split('|')
  for (const k of Object.keys(rec)) if (!(k in s.o)) return false
  for (const k of Object.keys(s.o)) {
    if (rec[k] === undefined) {
      if (!opt.includes(k)) return false
    } else if (!validate(rec[k], s.o[k]!)) {
      return false
    }
  }
  return true
}

const CENTS: Schema = { i: [0, MAX_CENTS] }
const DV: Schema = { u: [{ o: { kind: { l: 'unknown' } } }, { o: { kind: { l: 'known' }, date: 'd' } }] }
const AMTK: Schema = { u: [{ o: { kind: { l: 'known' }, cents: CENTS } }, { o: { kind: { l: 'unknown' } } }] }
const AMT: Schema = { u: [AMTK, { o: { kind: { l: 'notEntered' } } }] }
const CA: Schema = { e: 'available|unavailable|unknown' }
const TRI: Schema = { e: 'yes|no|unknown' }
const BA: Schema = { o: { amount: AMTK, counted: 'b' } }
const INST: Schema = { o: { on: 'd', cents: CENTS } }
const FACT: Schema = { o: { reported: 'b', on: DV } }
const CID: Schema = { s: [2, 7, /^c\d+$/] }
const INC: Schema = {
  o: {
    amount: AMT,
    expectedOn: DV,
    usableOn: DV,
    method: { e: 'cash|check|directDeposit|payCard|other|unknown' },
    confirmed: TRI,
    source: { e: 'job|socialSecurity|unemployment|other' },
    repeats: { e: 'once|weekly|everyTwoWeeks|monthly' },
  },
  q: 'source|repeats',
}
const PAYLOAD_SCHEMA: Schema = {
  o: {
    schema: { l: 1 },
    savedOn: 'd',
    plan: { u: ['n', { o: { start: 'd', lengthDays: { i: [1, 180] } } }] },
    dayOneLocked: 'b',
    planLengthUnsure: 'b',
    snapshot: {
      u: [
        'n',
        {
          o: {
            asOf: 'd',
            time: { u: ['n', { s: [0, 40] }] },
            cash: AMT,
            card: { o: { amount: { u: [AMT, { o: { kind: { l: 'notApplicable' } } }] }, access: CA } },
            bank: { o: { checking: BA, savings: BA }, q: 'checking|savings' },
          },
          q: 'bank',
        },
      ],
    },
    costs: {
      a: [
        0,
        60,
        {
          o: {
            id: CID,
            label: { s: [1, 80] },
            amount: AMT,
            schedule: {
              u: [
                { o: { kind: { l: 'once' }, on: DV } },
                {
                  o: {
                    kind: { l: 'daily' },
                    first: 'd',
                    last: { u: [{ o: { kind: { l: 'planEnd' } } }, { o: { kind: { l: 'date' }, date: 'd' } }] },
                  },
                },
                { o: { kind: { l: 'weekly' }, first: 'd', last: 'd' }, q: 'last' },
                { o: { kind: { l: 'monthly' }, dayOfMonth: { i: [1, 31] }, first: 'd', last: 'd' }, q: 'last' },
              ],
            },
            permitted: { e: 'cash|card|either|bank|otherOrBank|unknown' },
            assigned: { e: 'cash|card|bank|unassigned' },
            kind: {
              e: 'everyday|voluntaryHousehold|currentCardMinimum|otherBill|oldDormant|collector|courtOrdered|uncertain',
            },
            issuer: { e: 'original|other|unknown|notApplicable' },
            paid: { a: [0, 200, 'd'] },
            stillOwed: { a: [0, 50, { o: { date: 'd', on: 'd' } }] },
          },
          q: 'stillOwed',
        },
      ],
    },
    withdrawals: {
      a: [0, 60, { o: { id: { s: [2, 7, /^w\d+$/] }, on: 'd', cashReceived: CENTS, fee: AMT, reflected: 'b' } }],
    },
    income: { u: ['n', INC] },
    moreIncome: { a: [1, MAX_INCOMES - 1, INC] },
    timingRequests: {
      a: [
        0,
        20,
        {
          o: {
            costId: CID,
            original: INST,
            proposed: { a: [1, 2, INST] },
            agreedInPart: { u: ['n', { a: [1, 2, INST] }] },
            status: { e: 'drafted|asked|refused|noAnswer|agreedInFull|agreedInPart' },
          },
        },
      ],
    },
    hardshipRequest: {
      u: [
        'n',
        {
          o: {
            costId: CID,
            proposed: AMT,
            unknownTerms: { a: [0, 20, { s: [1, 40] }] },
            reportedExtras: { a: [0, 10, { o: { amount: AMT, on: DV } }] },
            confirmed: { u: ['n', { o: { confirmedOn: DV, from: 'd', through: DV, payment: CENTS } }] },
            status: { e: 'drafted|asked|pending|offered|accepted|confirmedEffective|refused|noAnswer' },
          },
        },
      ],
    },
    actionRecords: {
      a: [
        0,
        MAX_ACTIONS,
        {
          o: {
            id: { s: [2, 7, /^a\d+$/] },
            subject: { e: 'assistance|cardBalanceReturn' },
            routeId: { u: ['n', { s: [0, 80] }] },
            channel: { u: ['n', { s: [0, 40] }] },
            started: FACT,
            submitted: FACT,
            evidenceHeld: 'b',
            verificationRequested: FACT,
            response: FACT,
            responseKind: { e: 'approved|notApproved|other' },
            issued: TRI,
            usable: TRI,
            access: { u: [{ l: 'notApplicable' }, CA] },
          },
          q: 'responseKind',
        },
      ],
    },
    nextId: { i: [1, 1_000_000] },
  },
  q: 'moreIncome',
}

function buildAllowlistedObject(session: Session, savedOn: LocalDate): Record<string, unknown> | null {
  if (session.fictional !== null || !isLocalDate(savedOn)) return null
  const payload: Record<string, unknown> = {
    schema: 1,
    savedOn,
    plan: session.plan,
    dayOneLocked: session.dayOneLocked,
    planLengthUnsure: session.planLengthUnsure,
    snapshot: session.snapshot,
    costs: session.costs,
    withdrawals: session.withdrawals,
    income: session.income,
    ...(session.income !== null && session.moreIncome !== undefined && session.moreIncome.length > 0
      ? { moreIncome: session.moreIncome }
      : {}),
    timingRequests: session.timingRequests,
    hardshipRequest: session.hardshipRequest,
    actionRecords: session.actionRecords.map(({ note: _omitted, ...rest }) => rest),
    nextId: session.nextId,
  }
  return validate(payload, PAYLOAD_SCHEMA) ? payload : null
}

function isValidatedSession(candidate: unknown, rawPayload: unknown): candidate is Session {
  return validate(rawPayload, PAYLOAD_SCHEMA) && typeof candidate === 'object' && candidate !== null
}

function decodeValidatedSession(raw: unknown): { session: Session; savedOn: LocalDate } | null {
  if (!validate(raw, PAYLOAD_SCHEMA)) return null
  const rec = plainRecord(raw)
  if (
    rec === null ||
    (rec['moreIncome'] !== undefined && rec['income'] === null) ||
    !Array.isArray(rec['actionRecords'])
  ) {
    return null
  }
  for (const item of rec['actionRecords']) {
    const a = plainRecord(item)
    const resp = a === null ? null : plainRecord(a['response'])
    if (a !== null && a['responseKind'] !== undefined && resp?.['reported'] !== true) return null
  }
  const cloned: unknown = JSON.parse(JSON.stringify(rec))
  const clean = plainRecord(cloned)
  if (clean === null || typeof clean['savedOn'] !== 'string') return null
  const cleanActions = Array.isArray(clean['actionRecords'])
    ? clean['actionRecords'].map((item) => ({ ...plainRecord(item), note: null }))
    : []
  const assembled: unknown = {
    fictional: null,
    plan: clean['plan'],
    dayOneLocked: clean['dayOneLocked'],
    planLengthUnsure: clean['planLengthUnsure'],
    snapshot: clean['snapshot'],
    costs: clean['costs'],
    withdrawals: clean['withdrawals'],
    income: clean['income'],
    ...(clean['moreIncome'] !== undefined ? { moreIncome: clean['moreIncome'] } : {}),
    timingRequests: clean['timingRequests'],
    hardshipRequest: clean['hardshipRequest'],
    actionRecords: cleanActions,
    nextId: clean['nextId'],
  }
  return isValidatedSession(assembled, raw) ? { session: assembled, savedOn: clean['savedOn'] } : null
}

function parseEnvelope(raw: string):
  | {
      ok: true
      salt: Uint8Array<ArrayBuffer>
      saltB64: string
      iv: Uint8Array<ArrayBuffer>
      ciphertext: Uint8Array<ArrayBuffer>
    }
  | { ok: false; status: EnvelopeFailure } {
  if (raw.length === 0) return { ok: false, status: 'malformed' }
  if (utf8Bytes(raw).byteLength > MAX_RECORD_BYTES) return { ok: false, status: 'oversized' }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, status: 'malformed' }
  }
  const obj = plainRecord(parsed)
  if (obj === null || typeof obj['v'] !== 'number' || !Number.isInteger(obj['v'])) {
    return { ok: false, status: 'malformed' }
  }
  if (obj['v'] !== VAULT_VERSION) return { ok: false, status: 'unsupportedVersion' }
  const keys = Object.keys(obj)
  if (keys.length !== 4 || !keys.every((k) => k === 'v' || k === 's' || k === 'i' || k === 'c')) {
    return { ok: false, status: 'malformed' }
  }
  const [s, i, c] = [obj['s'], obj['i'], obj['c']]
  if (typeof s !== 'string' || typeof i !== 'string' || typeof c !== 'string') return { ok: false, status: 'malformed' }
  const [salt, iv, ciphertext] = [fromBase64Url(s), fromBase64Url(i), fromBase64Url(c)]
  if (
    salt === null ||
    salt.byteLength !== SALT_BYTES ||
    iv === null ||
    iv.byteLength !== IV_BYTES ||
    ciphertext === null ||
    ciphertext.byteLength < MIN_CIPHERTEXT_BYTES ||
    ciphertext.byteLength > MAX_PLAINTEXT_BYTES + 16
  ) {
    return { ok: false, status: 'malformed' }
  }
  return { ok: true, salt, saltB64: s, iv, ciphertext }
}

// ---- Web Crypto PBKDF2-HMAC-SHA-256 (600,000 iterations) + AES-256-GCM

async function deriveVaultKey(passphrase: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey('raw', utf8Bytes(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

async function commitEncrypted(
  cap: WriteCapability,
  key: CryptoKey,
  saltB64: string,
  payload: Record<string, unknown>,
  expectedBefore: string | null,
): Promise<SaveResult> {
  const plaintext = utf8Bytes(JSON.stringify(payload))
  if (plaintext.byteLength > MAX_PLAINTEXT_BYTES) return { ok: false, error: 'malformed' }
  const iv = new Uint8Array(IV_BYTES)
  crypto.getRandomValues(iv)
  let raw: string
  try {
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: utf8Bytes(AAD_TEXT), tagLength: TAG_BITS },
      key,
      plaintext,
    )
    raw = JSON.stringify({
      v: VAULT_VERSION,
      s: saltB64,
      i: toBase64Url(iv),
      c: toBase64Url(new Uint8Array(cipherBuf)),
    })
  } catch {
    return { ok: false, error: 'noCrypto' }
  }
  if (utf8Bytes(raw).byteLength > MAX_RECORD_BYTES) return { ok: false, error: 'malformed' }
  if (!isAuthorized(cap, 'write')) return { ok: false, error: 'unauthorized' }
  const latest = readRaw()
  if (!latest.ok) return latest
  if (latest.raw !== expectedBefore) return { ok: false, error: 'conflict' }
  const written = writeRaw(raw)
  return written.ok ? { ok: true, handle: { key, saltB64, lastWrittenRaw: raw } } : written
}

// ---- Public authorized adapter operations

export function inspectRecord(cap: ReadCapability): InspectResult {
  if (!isAuthorized(cap, 'read')) return { ok: false, error: 'unauthorized' }
  const found = readRaw()
  if (!found.ok) return found
  if (found.raw === null) return { ok: true, exists: false }
  const parsed = parseEnvelope(found.raw)
  return { ok: true, exists: true, raw: found.raw, status: parsed.ok ? 'valid' : parsed.status }
}

export async function createAndSave(
  cap: WriteCapability,
  passphrase: string,
  session: Session,
  savedOn: LocalDate,
  opts: { allowReplace: boolean; expectedRaw?: string | null },
): Promise<SaveResult> {
  if (!isAuthorized(cap, 'write')) return { ok: false, error: 'unauthorized' }
  if (session.fictional !== null) return { ok: false, error: 'practiceBlocked' }
  if (passphrase.length < MIN_PASSPHRASE_LENGTH) return { ok: false, error: 'malformed' }
  const payload = buildAllowlistedObject(session, savedOn)
  if (payload === null) return { ok: false, error: 'malformed' }
  if (!hasCryptoSupport()) return { ok: false, error: 'noCrypto' }

  const before = readRaw()
  if (!before.ok) return before
  if (!opts.allowReplace && before.raw !== null) return { ok: false, error: 'exists' }
  if (opts.expectedRaw !== undefined && before.raw !== opts.expectedRaw) return { ok: false, error: 'conflict' }

  const salt = new Uint8Array(SALT_BYTES)
  crypto.getRandomValues(salt)
  let key: CryptoKey
  try {
    key = await deriveVaultKey(passphrase, salt)
  } catch {
    return { ok: false, error: 'noCrypto' }
  }
  if (!isAuthorized(cap, 'write')) return { ok: false, error: 'unauthorized' }
  return commitEncrypted(cap, key, toBase64Url(salt), payload, before.raw)
}

export async function updateSaved(
  cap: WriteCapability,
  handle: VaultHandle,
  session: Session,
  savedOn: LocalDate,
  opts?: { forceReplace?: boolean },
): Promise<SaveResult> {
  if (!isAuthorized(cap, 'write')) return { ok: false, error: 'unauthorized' }
  if (session.fictional !== null) return { ok: false, error: 'practiceBlocked' }
  const payload = buildAllowlistedObject(session, savedOn)
  if (payload === null) return { ok: false, error: 'malformed' }
  if (!hasCryptoSupport()) return { ok: false, error: 'noCrypto' }

  const before = readRaw()
  if (!before.ok) return before
  if (opts?.forceReplace !== true && before.raw !== handle.lastWrittenRaw) return { ok: false, error: 'conflict' }
  return commitEncrypted(
    cap,
    handle.key,
    handle.saltB64,
    payload,
    opts?.forceReplace === true ? before.raw : handle.lastWrittenRaw,
  )
}

export async function unlockRecord(cap: ReadCapability, passphrase: string): Promise<UnlockResult> {
  if (!isAuthorized(cap, 'read')) return { ok: false, error: 'unauthorized' }
  if (!hasCryptoSupport()) return { ok: false, error: 'noCrypto' }
  const found = readRaw()
  if (!found.ok) return found
  if (found.raw === null) return { ok: false, error: 'notFound' }

  const parsed = parseEnvelope(found.raw)
  if (!parsed.ok) return { ok: false, error: parsed.status }

  let key: CryptoKey
  try {
    key = await deriveVaultKey(passphrase, parsed.salt)
  } catch {
    return { ok: false, error: 'noCrypto' }
  }
  if (!isAuthorized(cap, 'read')) return { ok: false, error: 'unauthorized' }

  let plainBuf: ArrayBuffer
  try {
    plainBuf = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: parsed.iv, additionalData: utf8Bytes(AAD_TEXT), tagLength: TAG_BITS },
      key,
      parsed.ciphertext,
    )
  } catch {
    return { ok: false, error: 'invalidAuth' }
  }
  if (!isAuthorized(cap, 'read')) return { ok: false, error: 'unauthorized' }

  let decoded: unknown
  try {
    decoded = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plainBuf))
  } catch {
    return { ok: false, error: 'malformed' }
  }
  const restored = decodeValidatedSession(decoded)
  if (restored === null) return { ok: false, error: 'malformed' }

  return {
    ok: true,
    session: restored.session,
    savedOn: restored.savedOn,
    handle: { key, saltB64: parsed.saltB64, lastWrittenRaw: found.raw },
  }
}

export function deleteRecord(cap: DeleteCapability): DeleteResult {
  return isAuthorized(cap, 'delete') ? removeRaw() : { ok: false, error: 'unauthorized' }
}
