// e2e/09-encrypted-save.spec.ts
// Browser verification of consent-gated encrypted personal-device saving in Chromium and WebKit
// (all 7 rows of docs/third-build/PRIVATE-SAVE.md + dirty-modal discard guard + shared-device print defaults).
import { webcrypto } from 'node:crypto'
import { expect, test } from './accessibility-fixture.ts'
import type { Page } from './privacy-guard.ts'

const PRIVATE_KEY = 'plan_vault_v1'
const TEST_PASS = 'harbor-lantern-94'
const WRONG_PASS = 'wrong-lantern-00'
const AAD = new TextEncoder().encode('plan_vault_v1:1')
const PBKDF2_ITERATIONS = 600_000

const fromB64Url = (text: string): Uint8Array<ArrayBuffer> => {
  const padded = text.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - (text.length % 4)) % 4)
  const buf = Buffer.from(padded, 'base64')
  const out = new Uint8Array(buf.byteLength)
  out.set(buf)
  return out
}

const b64u = (b: Uint8Array): string => Buffer.from(b).toString('base64url')

function parseEnvelopeJson(raw: string): { v: number; s: string; i: string; c: string } {
  const parsed: unknown = JSON.parse(raw)
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new Error('expected envelope object')
  const v: unknown = Reflect.get(parsed, 'v')
  const s: unknown = Reflect.get(parsed, 's')
  const i: unknown = Reflect.get(parsed, 'i')
  const c: unknown = Reflect.get(parsed, 'c')
  expect(Object.keys(parsed).toSorted()).toEqual(['c', 'i', 's', 'v'])
  if (typeof v !== 'number' || typeof s !== 'string' || typeof i !== 'string' || typeof c !== 'string') {
    throw new Error('invalid envelope fields')
  }
  return { v, s, i, c }
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error('expected object')
  return Object.fromEntries(Object.entries(value))
}

async function decryptVaultRecord(raw: string, passphrase: string): Promise<Record<string, unknown>> {
  const env = parseEnvelopeJson(raw)
  expect(env.v).toBe(1)
  const salt = fromB64Url(env.s)
  const iv = fromB64Url(env.i)
  const ct = fromB64Url(env.c)
  expect(salt.byteLength).toBe(16)
  expect(iv.byteLength).toBe(12)
  const subtle = webcrypto.subtle
  const baseKey = await subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  const key = await subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv, additionalData: AAD, tagLength: 128 }, key, ct)
  return asRecord(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(plain)))
}

async function makeSeededVaultRaw(passphrase: string): Promise<string> {
  const salt = new Uint8Array(16)
  const iv = new Uint8Array(12)
  webcrypto.getRandomValues(salt)
  webcrypto.getRandomValues(iv)
  const baseKey = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, [
    'deriveKey',
  ])
  const key = await webcrypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  )
  const payload = {
    schema: 1,
    savedOn: '2026-12-13',
    plan: { start: '2026-12-13', lengthDays: 7 },
    dayOneLocked: false,
    planLengthUnsure: false,
    snapshot: {
      asOf: '2026-12-13',
      time: null,
      cash: { kind: 'known', cents: 42_500 },
      card: { amount: { kind: 'notApplicable' }, access: 'unavailable' },
    },
    costs: [],
    withdrawals: [],
    income: null,
    timingRequests: [],
    hardshipRequest: null,
    actionRecords: [],
    nextId: 1,
  }
  const ct = await webcrypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: AAD, tagLength: 128 },
    key,
    new TextEncoder().encode(JSON.stringify(payload)),
  )
  return JSON.stringify({ v: 1, s: b64u(salt), i: b64u(iv), c: b64u(new Uint8Array(ct)) })
}

/** Enters a real plan through visible cover -> entry -> spending plan controls. */
async function createPlan(page: Page, cashDollars: string, cost?: { name: string; amount: string }): Promise<void> {
  await page.getByRole('button', { name: /Plan my money|See my spending plan|Continue my plan/i }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/spending/i)
  const cashInput = page.locator('#cash')
  if (!(await cashInput.isVisible())) {
    await page.locator('#chk-cash').check()
  }
  await cashInput.fill(cashDollars)
  if (cost !== undefined) {
    const dailyCheck = page.locator('#chk-daily')
    if (!(await dailyCheck.isChecked())) await dailyCheck.check()
    await page.locator('input[id$=":label"]').last().fill(cost.name)
    await page.locator('input[id$=":amount"]').last().fill(cost.amount)
    const cashOnly = page.getByRole('radio', { name: /Cash only/i }).last()
    if (await cashOnly.isVisible()) await cashOnly.check()
  }
  await page.getByRole('button', { name: /See my spending plan/i }).click()
  await expect(page.getByRole('button', { name: /Update my plan/i })).toBeVisible()
}

async function openSaveOptions(page: Page): Promise<void> {
  await page
    .getByRole('button', { name: /Save options|Saved on this device|Save conflict|Save failed|Saving…/i })
    .first()
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
}

async function completePersonalSave(page: Page, passphrase: string): Promise<void> {
  await openSaveOptions(page)
  const ownBtn = page.getByRole('button', { name: /My own phone or computer/i })
  if (await ownBtn.isVisible()) await ownBtn.click()
  const consent = page.getByRole('checkbox', { name: /Save my plan in this browser on my own device\./i })
  await expect(consent).not.toBeChecked()
  const contBtn = page.getByRole('button', { name: /Continue to passphrase/i })
  await expect(contBtn).toBeDisabled()
  await consent.check()
  await expect(contBtn).toBeEnabled()
  await contBtn.click()
  await page.getByLabel('New passphrase', { exact: true }).fill(passphrase)
  await page.getByLabel('Confirm passphrase', { exact: true }).fill(passphrase)
  await page.getByRole('button', { name: 'Save my plan', exact: true }).click()
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Saved on this device' })).toBeVisible({
    timeout: 20_000,
  })
}

async function updateCashFromPlan(page: Page, nextCash: string): Promise<void> {
  await page.getByRole('button', { name: /Update my plan/i }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Balances, costs & dates/i })
    .click()
  await expect(page.locator('#cash')).toBeVisible()
  await page.locator('#cash').fill(nextCash)
  await page.getByRole('button', { name: /See my spending plan/i }).click()
  await expect(page.getByRole('button', { name: /Update my plan/i })).toBeVisible()
}

async function addPurchaseFromPlan(page: Page, amount: string): Promise<void> {
  await page.getByRole('button', { name: /What if I buy it\?/i }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.locator('#trial-price').fill(amount)
  await dialog.getByRole('button', { name: /Add this cost to my plan/i }).click()
  await expect(dialog).toBeHidden()
}

test.describe('row 1: zero storage reads and writes on all non-consent paths', () => {
  test('default paths stay 100% memory-only with zero storage reads or writes and dirty-modal discard guard works @fast', async ({
    page,
    guard,
    a11y,
  }) => {
    a11y.notApplicable('behavior and privacy test; a11y verified in dedicated cover and modal checks')
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(guard.storageOps()).toEqual([])

    // Shared device choice -> zero storage access.
    await openSaveOptions(page)
    await page.getByRole('button', { name: /A shared or borrowed device/i }).click()
    await expect(page.getByRole('dialog')).toContainText('Closing this tab clears your work')
    await page.getByRole('button', { name: 'Keep working', exact: true }).click()
    expect(guard.storageOps()).toEqual([])

    // Practice example -> own device blocked, zero storage access.
    await page.getByRole('button', { name: 'Try an example', exact: true }).click()
    await page.getByRole('button', { name: 'Load Payday comparison example', exact: true }).click()
    await expect(page.getByRole('button', { name: /Update my plan/i })).toBeVisible()
    await openSaveOptions(page)
    await page.getByRole('button', { name: /Change device choice/i }).click()
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    await expect(page.getByRole('dialog')).toContainText('Practice examples stay in this tab only')
    await page.getByRole('button', { name: 'Keep working without saving', exact: true }).click()
    expect(guard.storageOps()).toEqual([])

    // Dirty-modal discard check — edit a receipt form, try to close, Keep editing gets focus, Escape keeps edits, Discard closes.
    await page.getByRole('button', { name: 'I got paid', exact: true }).click()
    const receiptDialog = page.getByRole('dialog')
    const amountField = receiptDialog.locator('#receipt-amount')
    await amountField.fill('50')
    await page.keyboard.press('Escape')
    await expect(receiptDialog.getByText('Discard your changes?')).toBeVisible()
    await expect(receiptDialog.getByRole('button', { name: 'Keep editing', exact: true })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(amountField).toHaveValue('50')
    await receiptDialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(receiptDialog.getByText('Discard your changes?')).toBeVisible()
    // Repeated Close click keeps the guard visible and refocuses Keep editing instead of silently closing.
    await receiptDialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(receiptDialog.getByText('Discard your changes?')).toBeVisible()
    await expect(receiptDialog.getByRole('button', { name: 'Keep editing', exact: true })).toBeFocused()
    // Closing cleanly via Cancel resets confirmDiscard so reopening and editing shows no stale warning.
    await receiptDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(receiptDialog).toBeHidden()
    await page.getByRole('button', { name: 'I got paid', exact: true }).click()
    await expect(receiptDialog).toBeVisible()
    await amountField.fill('25')
    await expect(receiptDialog.getByText('Discard your changes?')).toHaveCount(0)
    await receiptDialog.getByRole('button', { name: 'Close', exact: true }).click()
    await expect(receiptDialog.getByText('Discard your changes?')).toBeVisible()
    await receiptDialog.getByRole('button', { name: 'Discard changes', exact: true }).click()
    await expect(receiptDialog).toBeHidden()
    expect(guard.storageOps()).toEqual([])
  })

  test.describe('with pre-seeded encrypted record', () => {
    test.use({ allowEncryptedSave: true })

    test('fresh, skip, shared, decline, own alone, checkbox alone, canceled setup, and practice never read or write storage', async ({
      page,
      guard,
      a11y,
    }) => {
      test.setTimeout(90_000)
      a11y.notApplicable('negative zero-access storage observation test')
      const seededRaw = await makeSeededVaultRaw(TEST_PASS)
      await page.goto('/')
      await page.evaluate(
        ([k, v]) => {
          localStorage.setItem(k, v)
        },
        [PRIVATE_KEY, seededRaw] as const,
      )
      guard.resetStorageOps()

      // Fresh reload + automatic Skip must NOT read or write storage even though plan_vault_v1 exists.
      await page.reload()
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(guard.storageOps()).toEqual([])

      // Create real plan so consent UI is active.
      await createPlan(page, '250')
      expect(guard.storageOps()).toEqual([])

      // Shared device choice -> zero reads/writes.
      await openSaveOptions(page)
      await page.getByRole('button', { name: /A shared or borrowed device/i }).click()
      await page.getByRole('button', { name: 'Change device choice', exact: true }).click()

      // Own device alone -> zero reads/writes.
      await page.getByRole('button', { name: /My own phone or computer/i }).click()
      expect(guard.storageOps()).toEqual([])

      // Checkbox alone -> zero reads/writes.
      const consent = page.getByRole('checkbox', { name: /Save my plan in this browser on my own device\./i })
      await consent.check()
      expect(guard.storageOps()).toEqual([])

      // Canceled setup (typed passphrase, then Keep working without saving) -> zero reads/writes, fields reset on reopen.
      await page.getByRole('button', { name: /Continue to passphrase/i }).click()
      await page.getByLabel('New passphrase', { exact: true }).fill('temp-cancel-99')
      await page.getByLabel('Confirm passphrase', { exact: true }).fill('temp-cancel-99')
      await page.getByRole('button', { name: 'Keep working without saving', exact: true }).click()
      expect(guard.storageOps()).toEqual([])

      // Reopen Save options: consent is unchecked again and pre-seeded record was never read or altered.
      await openSaveOptions(page)
      await expect(
        page.getByRole('checkbox', { name: /Save my plan in this browser on my own device\./i }),
      ).not.toBeChecked()
      await page.getByRole('button', { name: 'Keep working without saving', exact: true }).click()
      expect(guard.storageOps()).toEqual([])

      // Verify pre-seeded ciphertext stayed byte-for-byte untouched.
      const still = await page.evaluate((k) => {
        Reflect.set(window, '__guardReading', true)
        try {
          return localStorage.getItem(k)
        } finally {
          Reflect.set(window, '__guardReading', false)
        }
      }, PRIVATE_KEY)
      expect(still).toBe(seededRaw)
    })
  })
})

test.describe('rows 2–7: authorized encrypted personal-device saving', () => {
  test.use({ allowEncryptedSave: true })

  test('row 2: confirm and save with seeded data, edit twice with fresh IVs, decrypt and verify allowlist, clean reload, explicit unlock restores exact plan @fast', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(120_000)
    a11y.notApplicable('end-to-end encrypted persistence and cryptographic verification')

    await page.goto('/')
    await createPlan(page, '731.19', { name: 'SEED-LABEL-KQ7', amount: '113.61' })

    // Record an action with a free-text note seed so we prove actionRecords[].note is excluded from storage!
    await page.getByRole('button', { name: 'Record what happened', exact: true }).click()
    await page.getByRole('radio', { name: 'Getting my release card balance back', exact: true }).check()
    await page.getByLabel('Note (optional)', { exact: true }).fill('SEED-NOTE-W9')
    await page.getByRole('button', { name: 'Write this record down', exact: true }).click()
    await expect(page.getByText('Record 1 saved.')).toBeVisible()
    await page.getByRole('button', { name: 'Back to my money picture', exact: true }).click()
    await expect(page.getByRole('button', { name: /Update my plan/i })).toBeVisible()

    // Confirm and save with passphrase.
    await completePersonalSave(page, TEST_PASS)
    await page.getByRole('button', { name: 'Keep working', exact: true }).click()

    const readVault = async (): Promise<{ keys: string[]; raw: string }> =>
      page.evaluate((k) => {
        Reflect.set(window, '__guardReading', true)
        try {
          return { keys: Object.keys(localStorage), raw: localStorage.getItem(k) ?? '' }
        } finally {
          Reflect.set(window, '__guardReading', false)
        }
      }, PRIVATE_KEY)

    const v1 = await readVault()
    expect(v1.keys).toEqual([PRIVATE_KEY])
    expect(v1.raw).not.toContain('73119')
    expect(v1.raw).not.toContain('731.19')
    expect(v1.raw).not.toContain('SEED-LABEL-KQ7')
    expect(v1.raw).not.toContain('SEED-NOTE-W9')
    const dec1 = await decryptVaultRecord(v1.raw, TEST_PASS)
    expect(dec1['schema']).toBe(1)
    expect(asRecord(dec1['snapshot'])['cash']).toEqual({ kind: 'known', cents: 73_119 })
    const costs1 = Array.isArray(dec1['costs']) ? dec1['costs'].map(asRecord) : []
    expect(costs1.some((c) => c['label'] === 'SEED-LABEL-KQ7' && asRecord(c['amount'])['cents'] === 11_361)).toBe(true)
    const actions1 = Array.isArray(dec1['actionRecords']) ? dec1['actionRecords'].map(asRecord) : []
    for (const a of actions1) expect('note' in a).toBe(false)
    const iv1 = parseEnvelopeJson(v1.raw).i

    // Edit 1: update cash to 614.28 -> fresh IV, updated decrypted payload.
    await updateCashFromPlan(page, '614.28')
    await expect.poll(async () => (await readVault()).raw, { timeout: 15_000 }).not.toBe(v1.raw)
    const v2 = await readVault()
    const iv2 = parseEnvelopeJson(v2.raw).i
    expect(iv2).not.toBe(iv1)
    const dec2 = await decryptVaultRecord(v2.raw, TEST_PASS)
    expect(asRecord(asRecord(dec2['snapshot'])['cash'])['cents']).toBe(61_428)

    // Edit 2: add an extra cost via What if I buy it? -> fresh IV again.
    await addPurchaseFromPlan(page, '47.50')
    await expect.poll(async () => (await readVault()).raw, { timeout: 15_000 }).not.toBe(v2.raw)
    const v3 = await readVault()
    const iv3 = parseEnvelopeJson(v3.raw).i
    expect(iv3).not.toBe(iv2)
    expect(iv3).not.toBe(iv1)
    const dec3 = await decryptVaultRecord(v3.raw, TEST_PASS)
    const costs3 = Array.isArray(dec3['costs']) ? dec3['costs'].map(asRecord) : []
    expect(costs3.some((c) => asRecord(c['amount'])['cents'] === 4_750)).toBe(true)

    // Reload: nothing visible on Cover, zero automatic localStorage reads.
    guard.resetStorageOps()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(guard.storageOps()).toEqual([])
    expect(await page.locator('body').textContent()).not.toContain('614.28')
    expect(await page.locator('body').textContent()).not.toContain('SEED-LABEL-ZM3')

    // Explicit unlock path via Open a saved plan -> Continue -> Open from this device.
    await page.getByRole('button', { name: 'Open a saved plan', exact: true }).click()
    expect(guard.storageOps()).toEqual([])
    await page.getByRole('button', { name: 'Open from this device', exact: true }).click()
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    expect(guard.storageOps()).toEqual([])
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await page.getByLabel('Passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Unlock saved plan', exact: true }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(/Saved on \d{4}-\d{2}-\d{2}/)).toBeVisible({ timeout: 20_000 })
    await expect(dialog).toContainText('$614.28')
    // Fresh opt-in checkbox starts unchecked.
    await expect(dialog.getByRole('checkbox', { name: /Keep updating my saved copy/i })).not.toBeChecked()
    await dialog.getByRole('button', { name: 'Open this plan', exact: true }).click()

    await expect(page.getByRole('heading', { level: 1 })).toContainText('$614.28')
    await guard.check()
  })

  test('row 3: wrong phrase and tampered ciphertext give identical neutral message; unsupported version and oversized input fail safely; in-memory plan survives', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(120_000)
    a11y.notApplicable('error-handling and tamper verification')

    const validRaw = await makeSeededVaultRaw(TEST_PASS)
    await page.goto('/')
    await createPlan(page, '250')

    // Seed valid record for wrong-passphrase test.
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PRIVATE_KEY, validRaw] as const)
    await openSaveOptions(page)
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await page.getByLabel('Passphrase', { exact: true }).fill(WRONG_PASS)
    await page.getByRole('button', { name: 'Unlock saved plan', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const wrongMsg = await dialog.locator('output').first().textContent({ timeout: 20_000 })
    expect(wrongMsg).toContain('did not unlock')

    // Tamper ciphertext byte -> must produce the IDENTICAL neutral error message.
    const env = parseEnvelopeJson(validRaw)
    const ct = Buffer.from(env.c, 'base64url')
    ct[0] = (ct[0] ?? 0) ^ 0xff
    const tamperedRaw = JSON.stringify({ ...env, c: ct.toString('base64url') })
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PRIVATE_KEY, tamperedRaw] as const)
    await page.getByLabel('Passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Unlock saved plan', exact: true }).click()
    const tamperMsg = await dialog.locator('output').first().textContent({ timeout: 20_000 })
    expect(tamperMsg).toBe(wrongMsg)

    // Unsupported version (v: 2) -> separate version message, no overwrite.
    const futureRaw = JSON.stringify({ ...env, v: 2 })
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PRIVATE_KEY, futureRaw] as const)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await expect(dialog).toContainText('different version')

    // Oversized input (> 65,536 bytes) -> damaged/too large message, rejected before crypto.
    const hugeRaw = JSON.stringify({ ...env, c: 'A'.repeat(70_000) })
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PRIVATE_KEY, hugeRaw] as const)
    await dialog.getByRole('button', { name: 'Keep working', exact: true }).click()
    await openSaveOptions(page)
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await expect(dialog).toContainText('damaged or too large')
    await dialog.getByRole('button', { name: 'Keep working', exact: true }).click()

    // In-memory $250 plan survived untouched throughout.
    await expect(page.getByRole('heading', { level: 1 })).toContainText('$250')
    await guard.check()
  })

  test('row 4: denied storage, quota exceeded, and missing crypto fail honestly while keeping in-memory work and paper path', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('failure-mode storage/crypto verification')

    await page.goto('/')
    await createPlan(page, '310')

    // 1. QuotaExceededError on setItem.
    await page.evaluate(() => {
      const orig: unknown = Reflect.get(Storage.prototype, 'setItem')
      Reflect.set(window, '__origSetItem', orig)
      Reflect.set(Storage.prototype, 'setItem', function () {
        throw new DOMException('quota exceeded', 'QuotaExceededError')
      })
    })
    await openSaveOptions(page)
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    await page.getByRole('checkbox', { name: /Save my plan in this browser on my own device\./i }).check()
    await page.getByRole('button', { name: /Continue to passphrase/i }).click()
    await page.getByLabel('New passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByLabel('Confirm passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Save my plan', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Browser storage is full', { timeout: 20_000 })
    await expect(page.getByRole('dialog')).not.toContainText('Saved on this device')

    // 2. Denied storage (SecurityError) on setItem.
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw new DOMException('blocked', 'SecurityError')
      }
    })
    await page.getByLabel('New passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByLabel('Confirm passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Save my plan', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('blocked saving to local storage', { timeout: 20_000 })

    // Restore setItem and verify missing crypto.subtle fails cleanly too.
    await page.evaluate(() => {
      const orig: unknown = Reflect.get(window, '__origSetItem')
      if (typeof orig === 'function') Reflect.set(Storage.prototype, 'setItem', orig)
      Object.defineProperty(crypto, 'subtle', { value: undefined, configurable: true })
    })
    await page.getByRole('button', { name: 'Keep working without saving', exact: true }).click()
    await openSaveOptions(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Save on this device', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('does not support encrypted saving')
    // Paper path remains directly available and work stays in memory.
    await page.getByRole('button', { name: 'Keep a paper copy', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/week sheet/i)
    await guard.check()
  })

  test('row 5: stop saving keeps plan editable in memory with zero further writes while earlier encrypted copy stays intact until deleted', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(90_000)
    a11y.notApplicable('stop-saving lifecycle verification')

    await page.goto('/')
    await createPlan(page, '400')
    await completePersonalSave(page, TEST_PASS)
    const before = await page.evaluate((k) => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem(k)
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    }, PRIVATE_KEY)
    expect(before).not.toBeNull()

    // Stop saving.
    await page.getByRole('dialog').getByRole('button', { name: 'Stop saving', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Saving is off')
    await expect(page.getByRole('dialog')).toContainText('earlier encrypted copy is still stored')
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working', exact: true }).click()

    // Edit plan in memory -> ZERO new writes, ciphertext untouched.
    guard.resetStorageOps()
    await updateCashFromPlan(page, '475')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('$475')
    expect(guard.storageOps().filter((op) => op.method === 'setItem')).toEqual([])
    const afterEdit = await page.evaluate((k) => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem(k)
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    }, PRIVATE_KEY)
    expect(afterEdit).toBe(before)

    // Explicitly delete saved copy -> removes record while keeping in-memory $475 plan.
    await openSaveOptions(page)
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete saved copy from this browser', exact: true })
      .click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete saved copy now', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Saved copy deleted from this browser')
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working without saving', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('$475')
    const afterDelete = await page.evaluate((k) => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem(k)
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    }, PRIVATE_KEY)
    expect(afterDelete).toBeNull()
    await guard.check()
  })

  test('row 6: lock now, switch to shared (keep locked and delete), shared week-sheet default, and pagehide/bfcache lock', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(120_000)
    a11y.notApplicable('lock, shared-switch, and page-exit lifecycle verification')

    await page.goto('/')
    await createPlan(page, '515')
    await completePersonalSave(page, TEST_PASS)

    // 1. Lock now clears visible private UI while keeping encrypted copy locked.
    await page.getByRole('dialog').getByRole('button', { name: 'Lock now', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/What do you need/i)
    expect(await page.locator('body').textContent()).not.toContain('515')
    const lockedRecord = await page.evaluate((k) => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem(k)
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    }, PRIVATE_KEY)
    expect(lockedRecord).not.toBeNull()

    // 2. Unlock, resume auto-save, then Switch to a shared device (keep saved copy locked).
    await openSaveOptions(page)
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await page.getByLabel('Passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Unlock saved plan', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('checkbox', { name: /Keep updating my saved copy/i })
      .check({ timeout: 20_000 })
    await page.getByRole('dialog').getByRole('button', { name: 'Open this plan', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('$515')

    await openSaveOptions(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Switch to a shared device', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Clear this tab and keep saved copy locked', exact: true })
      .click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/What do you need/i)
    await expect(page.locator('body')).toContainText('Shared device')
    expect(await page.locator('body').textContent()).not.toContain('515')

    // On a shared device, week sheet keeps return code unchecked by default.
    await createPlan(page, '180')
    await page.getByRole('button', { name: /Save or print/i }).click()
    const resumeCheck = page.getByRole('checkbox', { name: /Code to continue later/i })
    await expect(resumeCheck).not.toBeChecked()
    await expect(page.locator('body')).toContainText('shared printer')

    // 3. Simulated bfcache / pagehide locks visible plan and drops keys without deleting saved copy.
    await page.evaluate(() => {
      window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    })
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/What do you need/i)
    expect(await page.locator('body').textContent()).not.toContain('180')

    // 4. Unlock again, then Switch to a shared device -> Delete saved copy and clear this tab.
    await openSaveOptions(page)
    await page.getByRole('button', { name: /My own phone or computer/i }).click()
    await page.getByRole('button', { name: /Look for my saved plan on this device/i }).click()
    await page.getByLabel('Passphrase', { exact: true }).fill(TEST_PASS)
    await page.getByRole('button', { name: 'Unlock saved plan', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('checkbox', { name: /Keep updating my saved copy/i })
      .check({ timeout: 20_000 })
    await page.getByRole('dialog').getByRole('button', { name: 'Open this plan', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('$515')
    await openSaveOptions(page)
    await page.getByRole('dialog').getByRole('button', { name: 'Switch to a shared device', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete saved copy and clear this tab', exact: true })
      .click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/What do you need/i)
    const deletedAfterSwitch = await page.evaluate((k) => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem(k)
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    }, PRIVATE_KEY)
    expect(deletedAfterSwitch).toBeNull()
    await guard.check()
  })

  test('row 7: two tabs, delete without unlock, cross-tab conflict detection, explicit replace, delayed-write cancellation, and unrelated key untouched', async ({
    page,
    context,
    guard,
    a11y,
  }) => {
    test.setTimeout(120_000)
    a11y.notApplicable('multi-tab concurrency and isolation verification')

    await page.goto('/')
    // Plant an unrelated same-origin key to prove we never call localStorage.clear() or touch other keys.
    await page.evaluate(() => localStorage.setItem('unrelated_other_key', 'keep-me'))
    guard.resetStorageOps()

    await createPlan(page, '620')
    await completePersonalSave(page, TEST_PASS)
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working', exact: true }).click()

    // Tab 2 deletes the saved copy WITHOUT unlocking.
    const tab2 = await context.newPage()
    await tab2.goto('/')
    await openSaveOptions(tab2)
    await tab2.getByRole('button', { name: /My own phone or computer/i }).click()
    await tab2.getByRole('button', { name: /Delete saved copy from this browser/i }).click()
    await tab2.getByRole('button', { name: 'Delete saved copy now', exact: true }).click()
    await expect(tab2.getByRole('dialog')).toContainText('Saved copy deleted from this browser')
    await tab2.close()

    // Unrelated key MUST still be untouched.
    const unrelatedAfterDelete = await page.evaluate(() => {
      Reflect.set(window, '__guardReading', true)
      try {
        return { vault: localStorage.getItem('plan_vault_v1'), other: localStorage.getItem('unrelated_other_key') }
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    })
    expect(unrelatedAfterDelete).toEqual({ vault: null, other: 'keep-me' })

    // Tab 1 makes an edit -> MUST detect conflict (NOT silently resurrect the deleted copy!).
    await updateCashFromPlan(page, '640')
    await expect(page.getByRole('button', { name: /Save conflict|Save options/i }).first()).toBeVisible()
    await openSaveOptions(page)
    await expect(page.getByRole('dialog')).toContainText('Another tab changed or deleted')
    const stillNullDuringConflict = await page.evaluate(() => {
      Reflect.set(window, '__guardReading', true)
      try {
        return localStorage.getItem('plan_vault_v1')
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    })
    expect(stillNullDuringConflict).toBeNull()

    // Explicit replace writes the fresh copy and still leaves unrelated_other_key untouched.
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Replace saved copy with this plan', exact: true })
      .click()
    await expect(page.getByRole('dialog')).toContainText('Saved on this device', { timeout: 20_000 })
    const afterReplace = await page.evaluate(() => {
      Reflect.set(window, '__guardReading', true)
      try {
        return { vault: localStorage.getItem('plan_vault_v1'), other: localStorage.getItem('unrelated_other_key') }
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    })
    expect(afterReplace.vault).not.toBeNull()
    expect(afterReplace.other).toBe('keep-me')

    // Delayed completion during delete must NEVER resurrect plan_vault_v1.
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working', exact: true }).click()
    await page.evaluate(() => {
      const origEncrypt = crypto.subtle.encrypt.bind(crypto.subtle)
      Reflect.set(crypto.subtle, 'encrypt', async (...args: Parameters<SubtleCrypto['encrypt']>) => {
        await new Promise((r) => setTimeout(r, 400))
        return origEncrypt(...args)
      })
    })
    await updateCashFromPlan(page, '655')
    await openSaveOptions(page)
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Delete saved copy from this browser', exact: true })
      .click()
    await page.getByRole('dialog').getByRole('button', { name: 'Delete saved copy now', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('Saved copy deleted from this browser')
    await page.waitForTimeout(600)
    const afterDelayed = await page.evaluate(() => {
      Reflect.set(window, '__guardReading', true)
      try {
        return { vault: localStorage.getItem('plan_vault_v1'), other: localStorage.getItem('unrelated_other_key') }
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    })
    expect(afterDelayed).toEqual({ vault: null, other: 'keep-me' })

    // Clean up test-planted unrelated key before strict privacy-guard teardown check.
    await page.evaluate(() => {
      Reflect.set(window, '__guardReading', true)
      try {
        localStorage.removeItem('unrelated_other_key')
      } finally {
        Reflect.set(window, '__guardReading', false)
      }
    })
    await guard.check()
  })

  test('row 8: Clear my work during conflict drops credentials and resets device choice; loading fictional example synchronously stops autosave', async ({
    page,
    guard,
    a11y,
  }) => {
    test.setTimeout(30_000)
    a11y.notApplicable('credential-drop regression test')

    await page.goto('/')
    await createPlan(page, '420')
    await completePersonalSave(page, TEST_PASS)
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working', exact: true }).click()

    const readVault = async (): Promise<string | null> =>
      page.evaluate((k) => {
        Reflect.set(window, '__guardReading', true)
        try {
          return localStorage.getItem(k)
        } finally {
          Reflect.set(window, '__guardReading', false)
        }
      }, PRIVATE_KEY)

    // Force a conflict by changing the stored record from outside this tab, then trigger an edit.
    const conflictMarker = '{"v":1,"s":"conflict","i":"conflict","c":"conflict"}'
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [PRIVATE_KEY, conflictMarker] as const)
    await updateCashFromPlan(page, '430')
    await expect(page.getByRole('button', { name: /Save conflict|Save options/i }).first()).toBeVisible()

    // Clearing this tab during conflict must lock & drop credentials (resetting device choice to undecided).
    await page.getByRole('button', { name: 'Clear my work', exact: true }).first().click()
    await page.getByRole('button', { name: 'Clear my work now', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'No work is held on this page' })).toBeVisible()
    await page.getByRole('button', { name: 'Manage or delete a saved browser copy', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('button', { name: /My own phone or computer/i })).toBeVisible()
    await expect(dialog.getByRole('button', { name: 'Replace saved copy with this plan', exact: true })).toHaveCount(0)
    await dialog.getByRole('button', { name: 'Close', exact: true }).click()

    // Re-create a saved personal plan, slow down encrypt, edit + immediately Clear my work ->
    // credentials must drop synchronously so the encrypted record is never overwritten by the in-flight write.
    await page.evaluate((k) => localStorage.removeItem(k), PRIVATE_KEY)
    await page.getByRole('button', { name: 'Back to start', exact: true }).click()
    await createPlan(page, '510')
    await completePersonalSave(page, TEST_PASS)
    await page.getByRole('dialog').getByRole('button', { name: 'Keep working', exact: true }).click()
    const savedRaw = await readVault()
    expect(savedRaw).not.toBeNull()

    await page.evaluate(() => {
      const origEncrypt = crypto.subtle.encrypt.bind(crypto.subtle)
      Reflect.set(crypto.subtle, 'encrypt', async (...args: Parameters<SubtleCrypto['encrypt']>) => {
        await new Promise((r) => setTimeout(r, 400))
        return origEncrypt(...args)
      })
    })
    await updateCashFromPlan(page, '525')
    await page.getByRole('button', { name: 'Clear my work', exact: true }).first().click()
    await page.getByRole('button', { name: 'Clear my work now', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'No work is held on this page' })).toBeVisible()
    await page.waitForTimeout(600)
    expect(await readVault()).toBe(savedRaw)
    await expect(page.locator('footer')).toContainText('keep your plan in this tab')
    await guard.check()
  })
})
