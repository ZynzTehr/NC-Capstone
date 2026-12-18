// scripts/encrypted-plan.test.ts
// Real Web Crypto (600,000 PBKDF2-HMAC-SHA-256 + AES-256-GCM) unit suite for the personal-device vault adapter.
// Lives in scripts/ because it stubs globalThis.localStorage with Object.defineProperty (which src/ bans).
import { afterEach, beforeEach, describe, expect, test } from 'vite-plus/test'
import { apply, danaExampleSession, emptySession, type Session } from '../src/domain/index.ts'
import {
  createAndSave,
  deleteRecord,
  hasCryptoSupport,
  inspectRecord,
  invalidateThroughGeneration,
  issueDeleteCapability,
  issueReadCapability,
  issueWriteCapability,
  MAX_RECORD_BYTES,
  PBKDF2_ITERATIONS,
  PRIVATE_PLAN_KEY,
  revokeCapability,
  unlockRecord,
  updateSaved,
  VAULT_VERSION,
} from '../src/app/private-save/encrypted-plan.ts'

type MemoryStorage = Storage & {
  reads: number
  writes: number
  removes: number
  clears: number
  store: Map<string, string>
  failGet?: Error
  failSet?: Error
  failRemove?: Error
  ignoreRemove?: boolean
  onBeforeSet?: () => void
}

function makeFakeStorage(): MemoryStorage {
  const store = new Map<string, string>()
  const fake: MemoryStorage = {
    reads: 0,
    writes: 0,
    removes: 0,
    clears: 0,
    store,
    get length() {
      return store.size
    },
    clear() {
      fake.clears += 1
      store.clear()
    },
    getItem(key: string) {
      fake.reads += 1
      if (fake.failGet !== undefined) throw fake.failGet
      return store.get(key) ?? null
    },
    key(index: number) {
      return [...store.keys()][index] ?? null
    },
    removeItem(key: string) {
      fake.removes += 1
      if (fake.failRemove !== undefined) throw fake.failRemove
      if (fake.ignoreRemove !== true) store.delete(key)
    },
    setItem(key: string, value: string) {
      fake.writes += 1
      fake.onBeforeSet?.()
      if (fake.failSet !== undefined) throw fake.failSet
      store.set(key, value)
    },
  }
  return fake
}

function buildPersonalSession(): Session {
  let s = emptySession
  const step = (cmd: Parameters<typeof apply>[1]) => {
    const res = apply(s, cmd)
    if (!res.ok) throw new Error(`command failed: ${cmd.type} -> ${res.rejection.kind}`)
    s = res.session
    return res.createdId
  }
  step({ type: 'setPlan', start: '2026-12-13', lengthDays: 14 })
  step({
    type: 'setSnapshot',
    snapshot: {
      time: '9:00 AM',
      cash: { kind: 'known', cents: 4500 },
      card: { amount: { kind: 'known', cents: 3000 }, access: 'available' },
      bank: { checking: { amount: { kind: 'known', cents: 12000 }, counted: true } },
    },
  })
  const busId = step({
    type: 'addCost',
    cost: {
      label: 'Weekly bus pass SEED-LABEL-KQ7',
      amount: { kind: 'known', cents: 1800 },
      schedule: { kind: 'weekly', first: '2026-12-14' },
      permitted: 'cash',
      assigned: 'cash',
      kind: 'everyday',
      issuer: 'notApplicable',
    },
  })
  step({ type: 'markPaid', costId: busId!, on: '2026-12-14' })
  const cardCostId = step({
    type: 'addCost',
    cost: {
      label: 'Credit card minimum',
      amount: { kind: 'known', cents: 4200 },
      schedule: { kind: 'monthly', dayOfMonth: 18, first: '2026-12-18' },
      permitted: 'bank',
      assigned: 'bank',
      kind: 'currentCardMinimum',
      issuer: 'original',
    },
  })
  step({
    type: 'addHardshipRequest',
    costId: cardCostId!,
    terms: {
      proposed: { kind: 'known', cents: 1500 },
      unknownTerms: ['fees'],
      reportedExtras: [],
      confirmed: null,
    },
  })
  step({
    type: 'addWithdrawal',
    withdrawal: { on: '2026-12-13', cashReceived: 2000, fee: { kind: 'known', cents: 200 }, reflected: false },
  })
  step({
    type: 'setIncomes',
    incomes: [
      {
        amount: { kind: 'known', cents: 12000 },
        expectedOn: { kind: 'known', date: '2026-12-16' },
        usableOn: { kind: 'known', date: '2026-12-18' },
        method: 'directDeposit',
        confirmed: 'yes',
        source: 'job',
        repeats: 'everyTwoWeeks',
      },
    ],
  })
  step({
    type: 'addAction',
    action: {
      subject: 'assistance',
      routeId: 'food-ca-calfresh',
      channel: 'online',
      started: { reported: true, on: { kind: 'known', date: '2026-12-13' } },
      submitted: { reported: false, on: { kind: 'unknown' } },
      evidenceHeld: true,
      verificationRequested: { reported: false, on: { kind: 'unknown' } },
      response: { reported: false, on: { kind: 'unknown' } },
      issued: 'unknown',
      usable: 'unknown',
      access: 'notApplicable',
      note: 'PRIVATE-FREE-TEXT-NOTE-MUST-BE-EXCLUDED',
    },
  })
  return s
}

const originalStorageDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
let fakeStorage: MemoryStorage
let gen = 10

beforeEach(() => {
  gen += 10
  invalidateThroughGeneration(gen)
  fakeStorage = makeFakeStorage()
  Object.defineProperty(globalThis, 'localStorage', { value: fakeStorage, configurable: true, writable: true })
})

afterEach(() => {
  if (originalStorageDesc !== undefined) Object.defineProperty(globalThis, 'localStorage', originalStorageDesc)
  else Reflect.deleteProperty(globalThis, 'localStorage')
})

function parseRecord(raw: string): { v: unknown; s: unknown; i: unknown; c: unknown; keys: string[] } {
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null) throw new Error('expected JSON object')
  const entries = Object.entries(parsed)
  const map = new Map(entries)
  return {
    v: map.get('v'),
    s: map.get('s'),
    i: map.get('i'),
    c: map.get('c'),
    keys: entries.map(([key]) => key).toSorted(),
  }
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

describe('encrypted personal-device vault adapter', () => {
  test('uses fixed 600,000 PBKDF2 iterations and zero storage access on capability checks', () => {
    expect(PBKDF2_ITERATIONS).toBe(600_000)
    expect(PRIVATE_PLAN_KEY).toBe('plan_vault_v1')
    expect(hasCryptoSupport()).toBe(true)
    expect(fakeStorage.reads).toBe(0)
    expect(fakeStorage.writes).toBe(0)
  })

  test('round-trips full session, strips free-text action notes, hides plaintext, and rotates IV on every update', async () => {
    const session = buildPersonalSession()
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const created = await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    // Key is non-extractable and only the single expected key exists.
    expect(created.handle.key.extractable).toBe(false)
    expect([...fakeStorage.store.keys()]).toEqual([PRIVATE_PLAN_KEY])

    const raw1 = fakeStorage.store.get(PRIVATE_PLAN_KEY)!
    expect(raw1).not.toContain('SEED-LABEL-KQ7')
    expect(raw1).not.toContain('"cents":4500')
    expect(raw1).not.toContain('12000')
    expect(raw1).not.toContain('2026-12-13')
    expect(raw1).not.toContain('PRIVATE-FREE-TEXT-NOTE-MUST-BE-EXCLUDED')

    const env1 = parseRecord(raw1)
    expect(env1.keys).toEqual(['c', 'i', 's', 'v'])
    expect(env1.v).toBe(VAULT_VERSION)

    // Edit and save twice: fresh random IV on every write.
    const edited = apply(session, {
      type: 'setSnapshot',
      snapshot: {
        time: '11:30 AM',
        cash: { kind: 'known', cents: 5500 },
        card: { amount: { kind: 'known', cents: 3000 }, access: 'available' },
        bank: { checking: { amount: { kind: 'known', cents: 12000 }, counted: true } },
      },
    })
    if (!edited.ok) throw new Error('edit failed')
    const updated1 = await updateSaved(writeCap, created.handle, edited.session, '2026-12-13')
    expect(updated1.ok).toBe(true)
    if (!updated1.ok) return
    const env2 = parseRecord(fakeStorage.store.get(PRIVATE_PLAN_KEY)!)
    expect(env2.i).not.toBe(env1.i)
    expect(env2.c).not.toBe(env1.c)

    const updated2 = await updateSaved(writeCap, updated1.handle, edited.session, '2026-12-13')
    expect(updated2.ok).toBe(true)
    if (!updated2.ok) return
    const env3 = parseRecord(fakeStorage.store.get(PRIVATE_PLAN_KEY)!)
    expect(env3.i).not.toBe(env2.i)

    // Explicit unlock restores the latest confirmed plan exactly, with free-text action note excluded.
    const readCap = issueReadCapability({ device: 'own', explicitLookup: true, generation: gen })!
    const unlocked = await unlockRecord(readCap, 'cedar-bridge-49')
    expect(unlocked.ok).toBe(true)
    if (!unlocked.ok) return
    expect(unlocked.savedOn).toBe('2026-12-13')
    expect(unlocked.session.actionRecords[0]?.note).toBeNull()
    expect(unlocked.session).toEqual({
      ...edited.session,
      actionRecords: edited.session.actionRecords.map((a) => ({ ...a, note: null })),
    })
  })

  test('never silently overwrites an existing record and returns identical invalidAuth for wrong phrase and tamper', async () => {
    const session = buildPersonalSession()
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const created = await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })
    expect(created.ok).toBe(true)
    const originalRaw = fakeStorage.store.get(PRIVATE_PLAN_KEY)!

    const blocked = await createAndSave(writeCap, 'another-phrase-99', session, '2026-12-13', { allowReplace: false })
    expect(blocked).toEqual({ ok: false, error: 'exists' })
    expect(fakeStorage.store.get(PRIVATE_PLAN_KEY)).toBe(originalRaw)

    const readCap = issueReadCapability({ device: 'own', explicitLookup: true, generation: gen })!
    const wrong = await unlockRecord(readCap, 'wrong-passphrase-1')
    expect(wrong).toEqual({ ok: false, error: 'invalidAuth' })

    // Flip one character in ciphertext -> identical neutral invalidAuth error.
    const parsed = parseRecord(originalRaw)
    const cipher = String(parsed.c)
    const flippedC = (cipher[0] === 'A' ? 'B' : 'A') + cipher.slice(1)
    fakeStorage.store.set(PRIVATE_PLAN_KEY, JSON.stringify({ v: parsed.v, s: parsed.s, i: parsed.i, c: flippedC }))
    const tampered = await unlockRecord(readCap, 'cedar-bridge-49')
    expect(tampered).toEqual({ ok: false, error: 'invalidAuth' })
  })

  test('rejects unsupported version, oversized, and malformed records before PBKDF2', async () => {
    const readCap = issueReadCapability({ device: 'own', explicitLookup: true, generation: gen })!

    fakeStorage.store.set(PRIVATE_PLAN_KEY, JSON.stringify({ v: 2, s: 'x', i: 'y', c: 'z' }))
    expect(inspectRecord(readCap)).toMatchObject({ ok: true, exists: true, status: 'unsupportedVersion' })
    const start = Date.now()
    expect(await unlockRecord(readCap, 'any-passphrase')).toEqual({ ok: false, error: 'unsupportedVersion' })
    expect(Date.now() - start).toBeLessThan(150)

    fakeStorage.store.set(PRIVATE_PLAN_KEY, 'x'.repeat(MAX_RECORD_BYTES + 10))
    expect(inspectRecord(readCap)).toMatchObject({ ok: true, exists: true, status: 'oversized' })
    expect(await unlockRecord(readCap, 'any-passphrase')).toEqual({ ok: false, error: 'oversized' })

    fakeStorage.store.set(PRIVATE_PLAN_KEY, JSON.stringify({ v: 1, s: 'bad', i: 'bad', c: 'bad', extra: 1 }))
    expect(inspectRecord(readCap)).toMatchObject({ ok: true, exists: true, status: 'malformed' })
    expect(await unlockRecord(readCap, 'any-passphrase')).toEqual({ ok: false, error: 'malformed' })
  })

  test('blocks practice sessions with zero storage access and rejects revoked or stale capabilities', async () => {
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const practice = await createAndSave(writeCap, 'cedar-bridge-49', danaExampleSession, '2026-12-13', {
      allowReplace: true,
    })
    expect(practice).toEqual({ ok: false, error: 'practiceBlocked' })
    expect(fakeStorage.reads).toBe(0)
    expect(fakeStorage.writes).toBe(0)

    const session = buildPersonalSession()
    revokeCapability(writeCap)
    expect(await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: true })).toEqual({
      ok: false,
      error: 'unauthorized',
    })
    expect(fakeStorage.reads).toBe(0)
    expect(fakeStorage.writes).toBe(0)

    // Revoking generation during async PBKDF2 prevents commit (no stale write / no resurrection).
    const cap2 = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const inFlight = createAndSave(cap2, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })
    invalidateThroughGeneration(gen + 1)
    expect(await inFlight).toEqual({ ok: false, error: 'unauthorized' })
    expect(fakeStorage.store.has(PRIVATE_PLAN_KEY)).toBe(false)
  })

  test('detects cross-tab conflict and deletes only the single key without calling clear()', async () => {
    const session = buildPersonalSession()
    fakeStorage.store.set('unrelated_other_app_key', 'keep-me')
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const created = await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    // Simulate another tab overwriting the record.
    fakeStorage.store.set(PRIVATE_PLAN_KEY, '{"v":1,"s":"x","i":"y","c":"z"}')
    const conflicted = await updateSaved(writeCap, created.handle, session, '2026-12-13')
    expect(conflicted).toEqual({ ok: false, error: 'conflict' })
    expect(fakeStorage.store.get(PRIVATE_PLAN_KEY)).toBe('{"v":1,"s":"x","i":"y","c":"z"}')

    // Delete without unlocking removes only PRIVATE_PLAN_KEY and never calls clear().
    const delCap = issueDeleteCapability({ device: 'own', explicitDelete: true, generation: gen })!
    expect(deleteRecord(delCap)).toEqual({ ok: true })
    expect(fakeStorage.store.has(PRIVATE_PLAN_KEY)).toBe(false)
    expect(fakeStorage.store.get('unrelated_other_app_key')).toBe('keep-me')
    expect(fakeStorage.clears).toBe(0)

    // Delete failure must never claim success.
    fakeStorage.store.set(PRIVATE_PLAN_KEY, 'locked')
    fakeStorage.ignoreRemove = true
    expect(deleteRecord(delCap)).toEqual({ ok: false, error: 'storageDenied' })
  })

  test('maps storage denied and quota exceeded errors cleanly without throwing', async () => {
    const session = buildPersonalSession()
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!

    fakeStorage.failSet = Object.assign(new Error('quota'), { name: 'QuotaExceededError' })
    expect(await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })).toEqual({
      ok: false,
      error: 'quotaExceeded',
    })

    fakeStorage.failSet = undefined
    fakeStorage.failGet = Object.assign(new Error('denied'), { name: 'SecurityError' })
    const readCap = issueReadCapability({ device: 'own', explicitLookup: true, generation: gen })!
    expect(inspectRecord(readCap)).toEqual({ ok: false, error: 'storageDenied' })
    expect(await unlockRecord(readCap, 'cedar-bridge-49')).toEqual({ ok: false, error: 'storageDenied' })
  })

  test('rejects decrypted payloads carrying Object.prototype property names like toString or constructor', async () => {
    const session = buildPersonalSession()
    const writeCap = issueWriteCapability({ device: 'own', consentChecked: true, confirmed: true, generation: gen })!
    const created = await createAndSave(writeCap, 'cedar-bridge-49', session, '2026-12-13', { allowReplace: false })
    expect(created.ok).toBe(true)
    if (!created.ok) return

    const salt = new Uint8Array(16)
    const iv = new Uint8Array(12)
    crypto.getRandomValues(salt)
    crypto.getRandomValues(iv)
    const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode('cedar-bridge-49'), 'PBKDF2', false, [
      'deriveKey',
    ])
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt'],
    )
    const poisoned = {
      schema: 1,
      savedOn: '2026-12-13',
      plan: session.plan,
      dayOneLocked: session.dayOneLocked,
      planLengthUnsure: session.planLengthUnsure,
      snapshot: session.snapshot,
      costs: session.costs,
      withdrawals: session.withdrawals,
      income: session.income,
      timingRequests: session.timingRequests,
      hardshipRequest: session.hardshipRequest,
      actionRecords: [],
      nextId: session.nextId,
      toString: 'poison',
    }
    const cipherBuf = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('plan_vault_v1:1'), tagLength: 128 },
      key,
      new TextEncoder().encode(JSON.stringify(poisoned)),
    )
    fakeStorage.store.set(
      PRIVATE_PLAN_KEY,
      JSON.stringify({
        v: VAULT_VERSION,
        s: toBase64Url(salt),
        i: toBase64Url(iv),
        c: toBase64Url(new Uint8Array(cipherBuf)),
      }),
    )
    const readCap = issueReadCapability({ device: 'own', explicitLookup: true, generation: gen })!
    expect(await unlockRecord(readCap, 'cedar-bridge-49')).toEqual({ ok: false, error: 'malformed' })
  })
})
