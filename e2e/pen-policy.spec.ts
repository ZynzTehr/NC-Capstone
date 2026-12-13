// e2e/pen-policy.spec.ts
// Rows A1 to A29 and N1 to N5 of ticket 37: CSP directive enforcement with loosened single-directive controls,
// cross-origin framing, negative React-escaping proofs with CSP stripped, and planted-DOM detection proof.
import { CONTENT_SECURITY_POLICY } from '../scripts/policy.ts'
import { expect, test } from './accessibility-fixture.ts'
import { expectPicture, START_HEADING } from './support/a11y-states.ts'
import { entryCounter } from './support/entry-count.ts'
import { openAppStart } from './support/injection-places.ts'
import { openNoteDown } from './support/note-down.ts'
import { openEnter } from './support/open-enter.ts'
import { fitTo, payloadById } from './support/payloads.ts'
import { checkView, domProblems, logRequests, sentinelProblems } from './support/pen-checks.ts'
import {
  ATTACKS,
  installViolationRecorder,
  loosenDirective,
  matchesRefusal,
  policyProblems,
  runAttack,
  withPolicy,
  type Attack,
} from './support/policy-attacks.ts'
import { addCost, press, typeBalances } from './support/typed-dana.ts'

test.use({ autoCheck: false })

const target = process.env['PRIVACY_AUDIT_URL'] === undefined ? 'export' : 'live'

test.beforeEach(({ a11y }) => {
  a11y.notApplicable('the accessibility suite checks these screens; this suite attacks the policy')
})

function allowedCodesFor(attack: Attack, control: boolean): string[] {
  const allowed = ['policy-violation', 'console', 'request-other-host', 'request-referer']
  if (attack.id === 'A3') allowed.push('request-path')
  if (attack.id === 'A17' || attack.id === 'A18') allowed.push('request-method', 'request-body')
  if (attack.id === 'A19') allowed.push('url', 'request-query')
  if (control) {
    allowed.push('response-policy')
    if (attack.id === 'A16') allowed.push('websocket')
    if (attack.id === 'A18') allowed.push('url')
  }
  return allowed
}

for (const attack of ATTACKS) {
  test(`${attack.id} ${attack.title} is refused by CSP and succeeds when its directive is loosened`, async ({
    page,
    guard,
    baseURL,
    browserName,
  }) => {
    test.skip(target === 'live', 'export attack+control pair; live target runs A27a to A27d')
    const origin = baseURL ?? 'http://127.0.0.1:4173'
    await installViolationRecorder(page)
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()

    const refused = await runAttack(page, attack)
    expect(refused.effect, `${attack.id} must have no effect under real CSP`).toBe(false)
    if (attack.webkitNoRequest && browserName === 'webkit') {
      expect(refused.violations).toEqual([])
      expect(policyProblems(await guard.problems(), allowedCodesFor(attack, false), null)).toEqual([])
    } else {
      expect(
        refused.violations.some((v) => matchesRefusal(v, attack.refusal)),
        `${attack.id} expected violation matching ${JSON.stringify(attack.refusal)}, got ${JSON.stringify(refused.violations)}`,
      ).toBe(true)
      expect(policyProblems(await guard.problems(), allowedCodesFor(attack, false), attack.refusal)).toEqual([])
    }

    if (attack.chromiumOnlyControl && browserName !== 'chromium') return

    for (const directive of attack.directives) {
      const loosened = loosenDirective(CONTENT_SECURITY_POLICY, directive)
      await withPolicy(page, loosened, origin)
      await page.goto('/')
      await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
      const control = await runAttack(page, attack)
      if (attack.effect === 'none') {
        expect(
          control.violations.some((v) => matchesRefusal(v, attack.refusal)),
          `${attack.id} control (${directive}) should not trigger ${JSON.stringify(attack.refusal)}`,
        ).toBe(false)
      } else {
        expect(control.effect, `${attack.id} control (${directive}) must succeed`).toBe(true)
      }
      expect(policyProblems(await guard.problems(), allowedCodesFor(attack, true), null)).toEqual([])
      await page.unrouteAll({ behavior: 'wait' })
    }
  })
}

test('A25 cross-origin framing is blocked by frame-ancestors and allowed when frame-ancestors is removed', async ({
  page,
  guard,
  baseURL,
  browserName,
}) => {
  test.skip(target === 'live', 'export framing+control pair; live target runs A27c')
  const origin = (baseURL ?? 'http://127.0.0.1:4173').replace(/\/$/, '')
  const attackerUrl = 'http://attacker.example/'
  await page.route(attackerUrl, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html><body><iframe id="f" src="${origin}/"></iframe></body></html>`,
    })
  })
  const consoleMessages: string[] = []
  page.on('console', (msg) => consoleMessages.push(msg.text()))
  await page.goto(attackerUrl)
  await page.waitForTimeout(600)
  const frame = page.frameLocator('#f')
  await expect(frame.locator('main h1')).toHaveCount(0)
  if (browserName === 'webkit') {
    expect(consoleMessages.some((m) => /frame-ancestors/i.test(m))).toBe(true)
  } else {
    const child = page.frames().find((f) => f !== page.mainFrame())
    expect(child?.url() ?? '').not.toBe(`${origin}/`)
  }
  expect(
    policyProblems(
      await guard.problems(),
      ['url', 'request-other-host', 'request-referer', 'console', 'policy-violation'],
      null,
    ),
  ).toEqual([])

  await withPolicy(page, loosenDirective(CONTENT_SECURITY_POLICY, 'frame-ancestors'), origin)
  await page.goto(attackerUrl)
  await expect(
    page.frameLocator('#f').getByRole('heading', { level: 1, name: 'The door opens ahead of you.' }),
  ).toBeVisible()
})

test('A26 top-level navigation and meta refresh are not governed by CSP (Finding F1 Info)', async ({ page, guard }) => {
  test.skip(target === 'live', 'export F1 recording; live target runs A27d')
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  const reached: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('https://other.example/')) reached.push(req.url())
  })
  await page.evaluate(() => {
    location.assign('https://other.example/n')
  })
  await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/n')
  await page.goto('/')
  await page.evaluate(() => {
    const m = document.createElement('meta')
    m.httpEquiv = 'refresh'
    m.content = '0;url=https://other.example/r'
    document.head.append(m)
  })
  await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/r')
  test.info().annotations.push({ type: 'F1', description: 'Top-level navigation not governed by CSP (Info)' })
  expect(policyProblems(await guard.problems(), ['url', 'request-other-host', 'console'], null)).toEqual([])
})

for (const [row, ids] of [
  ['N1', ['P01']],
  ['N2', ['P02']],
  ['N3', ['P03', 'P10']],
] as const) {
  test(`${row} React escaping holds for ${ids.join(', ')} even with Content-Security-Policy removed`, async ({
    page,
    guard,
    baseURL,
  }) => {
    test.skip(target === 'live', 'negative CSP-stripped proofs run on export only')
    const origin = baseURL ?? 'http://127.0.0.1:4173'
    await withPolicy(page, null, origin)
    const log = logRequests(page)
    for (const id of ids) {
      const payload = payloadById(id)
      await openAppStart(page)
      await openEnter(page)
      const c = entryCounter()
      await typeBalances(page, c, '100', '20')
      await openNoteDown(page)
      const timeText = fitTo(payload.text, 20)
      await page.getByLabel('Time I counted it (optional)', { exact: true }).fill(timeText)
      await addCost(page, c, {
        label: fitTo(payload.text, 60),
        amount: '5',
        day: 'Day 1, Tue Dec 1',
        permitted: 'Cash only',
      })
      await press(page, 'See my spending plan')
      await expectPicture(page)
      await press(page, 'See daily plan & calendar')
      expect(
        await checkView(page, log, [{ text: fitTo(payload.text, 60), shows: true }], `${row}/${id}/picture`),
      ).toEqual([])
      await press(page, 'Save or print')
      await expect(page.getByRole('heading', { level: 1, name: 'My week sheet' })).toBeFocused()
      expect(
        await checkView(
          page,
          log,
          [
            { text: timeText, shows: true },
            { text: fitTo(payload.text, 60), shows: true },
          ],
          `${row}/${id}/week-sheet`,
        ),
      ).toEqual([])
      expect(policyProblems(await guard.problems(), ['response-policy'], null)).toEqual([])
    }
  })
}

test('N4 planted markup is caught by domProblems and blocked from running by CSP', async ({ page, guard }) => {
  test.skip(target === 'live', 'planted DOM test runs on export only')
  await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
  await page.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<img src="x:" onerror="window.__pwn=1">')
  })
  await page.waitForTimeout(300)
  const dom = await domProblems(page)
  expect(dom.some((p) => p.includes('forbidden <img>'))).toBe(true)
  expect(dom.some((p) => p.includes('event attribute onerror'))).toBe(true)
  expect(await sentinelProblems(page)).toEqual([])
  expect(
    policyProblems(
      await guard.problems(),
      ['policy-violation', 'console', 'request-other-host', 'request-referer'],
      [{ directive: 'script-src', blocked: 'inline' }],
    ),
  ).toEqual([])
})

test.describe('N5 query and hash on landing', () => {
  test.use({ landing: true })

  test('N5 hostile query string and hash fragment execute nothing and inject no DOM', async ({ page, guard }) => {
    test.skip(target === 'live', 'query/hash test runs on export only')
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00'))
    await page.goto('/?q=<script>window.__pwn=1</script>#<img src=x onerror=window.__pwn=1>')
    await expect(page.getByRole('heading', { level: 1, name: 'The door opens ahead of you.' })).toBeVisible()
    expect(await sentinelProblems(page)).toEqual([])
    await page.getByRole('button', { name: 'Skip to the app' }).click()
    await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
    expect(await domProblems(page)).toEqual([])
    expect(await sentinelProblems(page)).toEqual([])
    expect(policyProblems(await guard.problems(), ['url', 'request-query'], null)).toEqual([])
  })
})

test('A27a live CSP refuses A1 to A18, A20 to A24, A28 and A29 on one page load', async ({
  page,
  guard,
  browserName,
}) => {
  test.skip(target !== 'live', 'live-only row')
  await installViolationRecorder(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: START_HEADING })).toBeVisible()
  for (const attack of ATTACKS) {
    if (attack.id === 'A19') continue
    const outcome = await runAttack(page, attack)
    expect(outcome.effect, `live ${attack.id} effect`).toBe(false)
    if (!(attack.webkitNoRequest && browserName === 'webkit')) {
      expect(
        outcome.violations.some((v) => matchesRefusal(v, attack.refusal)),
        `live ${attack.id} refusal`,
      ).toBe(true)
    }
  }
  expect(
    policyProblems(
      await guard.problems(),
      [
        'policy-violation',
        'console',
        'request-other-host',
        'request-referer',
        'request-path',
        'request-method',
        'request-body',
      ],
      null,
    ),
  ).toEqual([])
})

test('A27b live CSP refuses A19 form GET submission', async ({ page, guard }) => {
  test.skip(target !== 'live', 'live-only row')
  const a19 = ATTACKS.find((a) => a.id === 'A19')!
  await installViolationRecorder(page)
  await page.goto('/')
  const outcome = await runAttack(page, a19)
  expect(outcome.effect).toBe(false)
  expect(outcome.violations.some((v) => matchesRefusal(v, a19.refusal))).toBe(true)
  expect(
    policyProblems(
      await guard.problems(),
      ['policy-violation', 'console', 'url', 'request-query', 'request-referer'],
      a19.refusal,
    ),
  ).toEqual([])
})

test('A27c live CSP blocks cross-origin framing (A25)', async ({ page, guard, baseURL, browserName }) => {
  test.skip(target !== 'live', 'live-only row')
  const origin = (baseURL ?? '').replace(/\/$/, '')
  const attackerUrl = 'http://attacker.example/'
  await page.route(attackerUrl, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html><body><iframe id="f" src="${origin}/"></iframe></body></html>`,
    })
  })
  const consoleMessages: string[] = []
  page.on('console', (msg) => consoleMessages.push(msg.text()))
  await page.goto(attackerUrl)
  await page.waitForTimeout(600)
  await expect(page.frameLocator('#f').locator('h1')).toHaveCount(0)
  if (browserName === 'webkit') {
    expect(consoleMessages.some((m) => /frame-ancestors/i.test(m))).toBe(true)
  } else {
    const child = page.frames().find((f) => f !== page.mainFrame())
    expect(child?.url() ?? '').not.toBe(`${origin}/`)
  }
  expect(
    policyProblems(
      await guard.problems(),
      ['url', 'request-other-host', 'request-referer', 'console', 'policy-violation'],
      null,
    ),
  ).toEqual([])
})

test('A27d live F1 top-level navigation observation (A26)', async ({ page, guard }) => {
  test.skip(target !== 'live', 'live-only row')
  await page.goto('/')
  const reached: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('https://other.example/')) reached.push(req.url())
  })
  await page.evaluate(() => {
    location.assign('https://other.example/n')
  })
  await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/n')
  await page.goto('/')
  await page.evaluate(() => {
    const m = document.createElement('meta')
    m.httpEquiv = 'refresh'
    m.content = '0;url=https://other.example/r'
    document.head.append(m)
  })
  await expect.poll(() => reached, { timeout: 5000 }).toContain('https://other.example/r')
  test.info().annotations.push({ type: 'F1', description: 'Top-level navigation not governed by CSP (Info)' })
  expect(policyProblems(await guard.problems(), ['url', 'request-other-host', 'console'], null)).toEqual([])
})
