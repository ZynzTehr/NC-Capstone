// src/packages/content/card-evidence.test.ts
// Unit suite card-evidence: rows E1 to E7, U1 to U13 and V1 to V4 of ticket 20.
import { describe, expect, test } from 'vite-plus/test'
import { findBannedPhrases } from './banned-phrases.ts'
import { collectStrings } from './banned-phrases.test.ts'
import * as content from './index.ts'
import {
  cardGuide,
  checkContent,
  exampleNotices,
  guideWithdrawnNotice,
  longDate,
  register,
  validateRegister,
  type CardExampleRecord,
  type CardGuideRecord,
  type CardGuideView,
  type ExampleView,
  type Register,
} from './index.ts'
import { checkedDate, firstStaleDay, lastCurrentDay } from './register-dates.ts'

const guideRecord = (): CardGuideRecord => {
  const found = register.find((record): record is CardGuideRecord => record.kind === 'cardGuide')
  if (found === undefined) throw new Error('no card-guide record')
  return found
}

const exampleRecord = (id: 'jpy8' | 'release-pay'): CardExampleRecord => {
  const found = register.find(
    (record): record is CardExampleRecord => record.kind === 'cardExample' && record.id === id,
  )
  if (found === undefined) throw new Error(`no card-example record ${id}`)
  return found
}

const asGuide = (view: CardGuideView | null): Extract<CardGuideView, { view: 'guide' }> => {
  if (view === null || !('defaultQuestion' in view)) throw new Error('expected guide view')
  return view
}

const asDetail = (example: ExampleView | undefined): Extract<ExampleView, { view: 'detail' }> => {
  if (example === undefined || !('provisions' in example)) throw new Error('expected detail example')
  return example
}

const withGuide = (change: Partial<CardGuideRecord>): Register =>
  register.map((record) => (record.kind === 'cardGuide' ? { ...record, ...change } : record))

const withExample = (id: 'jpy8' | 'release-pay', change: Partial<CardExampleRecord>): Register =>
  register.map((record) => (record.kind === 'cardExample' && record.id === id ? { ...record, ...change } : record))

const kinds = (from: Register): string[] => validateRegister(from).map((problem) => problem.kind)

const agreementRowOf = (change: Partial<CardExampleRecord>): string | undefined =>
  asGuide(cardGuide('2026-12-02', withExample('jpy8', change))).examples[0]?.head.rows[2]?.value

describe('card-evidence: E1 to E7', () => {
  test('E1 cardGuide for a card that matches no example', () => {
    const guide = asGuide(cardGuide('2026-12-02'))
    expect(guide).toMatchObject({ view: 'guide', warning: null })
    expect(guide.defaultQuestion).toBe('How can I get my entire remaining balance without issuer fees?')
    expect(guide.asks).toEqual([
      'Which online, phone, mail, check, transfer or cash options apply to my card?',
      'What conditions apply before I use the card?',
      'What ID or address do they need from me?',
      'When does the money become usable?',
      'What third-party, travel or check-cashing costs could I face?',
    ])
    expect(guide.askNotes).toEqual([
      'Before you travel for a teller withdrawal, confirm that the branch accepts it, what it charges and what limits it sets.',
      'The name of the bank that issued a card does not show that you can walk in and get cash.',
    ])
    for (const line of [...guide.asks, ...guide.bank.topics]) expect(line.endsWith('?'), line).toBe(true)
    const generalLines = [
      ...guide.intro,
      ...guide.asks,
      ...guide.askNotes,
      ...guide.pending,
      ...guide.bank.intro,
      ...guide.bank.topics,
      ...guide.bank.notes,
    ]
    for (const line of generalLines) {
      expect(line, line).not.toMatch(/\d|\$|JPay|Release Pay/)
    }
  })

  test('E2 the JPY8 detail view separates declining before use from cancellation', () => {
    const view = asGuide(cardGuide('2026-12-02'))
    const jpy8 = asDetail(view.examples[0])
    expect(jpy8.head.id).toBe('jpy8')
    expect(jpy8.provisions).toHaveLength(3)
    const first = jpy8.provisions[0]
    const second = jpy8.provisions[1]
    if (first === undefined || second === undefined) throw new Error('missing JPY8 provisions')
    expect(first.heading).toBe('Before first use: declining the agreement')
    const firstText = first.lines.join(' ')
    expect(firstText).toContain('phone')
    expect(firstText).toContain('before any card use')
    expect(firstText).toContain('valid residential address')
    expect(firstText).not.toContain('cancellation')
    expect(second.heading).toBe('After cancellation: the remaining balance')
    const secondText = second.lines.join(' ')
    expect(secondText).toContain('cancellation')
    expect(secondText).toContain('ACH')
    expect(secondText).not.toContain('phone')
    expect(secondText).not.toContain('residential')
    for (const line of first.lines) expect(second.lines).not.toContain(line)
  })

  test('E3 the JPY8 teller provision', () => {
    const jpy8 = asDetail(asGuide(cardGuide('2026-12-02')).examples[0])
    const teller = jpy8.provisions[2]
    expect(teller).toEqual({
      heading: 'Teller withdrawals',
      lines: [
        'The issuer fee is zero dollars. Third-party charges, branch acceptance and limits still need checking.',
        'This site has not verified any named branch or any way to request by mail.',
      ],
    })
  })

  test('E4 the Release Pay detail view', () => {
    const releasePay = asDetail(asGuide(cardGuide('2026-12-02')).examples[1])
    expect(releasePay.head.id).toBe('release-pay')
    expect(releasePay.provisions).toEqual([
      {
        heading: 'How to ask for the balance',
        lines: [
          'The public site offers a check or an ACH transfer at no cost, online or by phone.',
          'A mailed check does not show that a request can be made by mail.',
        ],
      },
    ])
    expect(releasePay.questions).toEqual([
      'How would the money be delivered to me, by check or by ACH, and where would it go?',
      'Which bank would an ACH transfer need, and what bank details would I give?',
      'What will they ask me to confirm about who I am before they act on my request?',
      'How long is it from my request until the money is usable?',
    ])
    expect(releasePay.source.url).toBe('https://releasepay.com/')
    expect(JSON.stringify(releasePay)).not.toMatch(/request can be mailed|request by mail/i)
  })

  test('E5 planted non-current example statuses show questionsOnly with no terms', () => {
    const jpy8 = exampleRecord('jpy8')
    const provisionLines = jpy8.provisions.flatMap((provision) => provision.lines)
    for (const status of ['historicalLead', 'unknown', 'conflict'] as const) {
      const view = asGuide(cardGuide('2026-12-02', withExample('jpy8', { status })))
      const example = view.examples[0]
      expect(example).toMatchObject({
        view: 'questionsOnly',
        notice: exampleNotices[status],
        questions: jpy8.questions,
        source: jpy8.links[0],
      })
      expect(example).not.toHaveProperty('provisions')
      const serialized = JSON.stringify(example)
      for (const line of provisionLines) expect(serialized).not.toContain(line)
      expect(serialized).not.toContain('zero dollars')
      expect(serialized).not.toContain('no cost')
    }
  })

  test('E6 no place, brand or date selects an example', () => {
    const onlyRelease = withGuide({ exampleIds: ['release-pay'] })
    for (const day of ['2026-12-02', '2026-12-10', lastCurrentDay('release-pay')]) {
      const view = asGuide(cardGuide(day, onlyRelease))
      expect(view.examples.map((example) => example.head.id)).toEqual(['release-pay'])
    }
    expect(cardGuide.length).toBe(1)
  })

  test('E7 day 30 is current and day 31 is stale', () => {
    const day30 = asGuide(cardGuide(lastCurrentDay('card-guide')))
    expect(day30.warning).toBeNull()
    expect(day30.examples.map((example) => ('provisions' in example ? 'detail' : 'other'))).toEqual([
      'detail',
      'detail',
    ])

    const day31 = asGuide(cardGuide(firstStaleDay('card-guide')))
    expect(day31.warning).toBe(
      `The questions on this page were last checked on ${longDate(checkedDate('card-guide'))}. That is more than 30 days ago. The official pages may have changed.`,
    )
    expect(day31.asks).toEqual(day30.asks)
    expect(day31.askNotes).toEqual(day30.askNotes)
    expect(day31.pending).toEqual(day30.pending)
    expect(day31.bank).toEqual(day30.bank)
    for (const example of day31.examples) {
      expect(example).toMatchObject({
        view: 'staleFallback',
        warning: `The terms in this example were last checked on ${longDate(checkedDate(example.head.id))}. That is more than 30 days ago, so they are not shown here. Use the official source below.`,
      })
      expect(example).toHaveProperty('source')
      expect(example).not.toHaveProperty('provisions')
      expect(example).not.toHaveProperty('questions')
    }
  })
})

describe('card-evidence: U1 to U13', () => {
  test('U1 the shipped register is valid and holds the three new records value for value', () => {
    expect(validateRegister()).toEqual([])
    expect(guideRecord()).toEqual({
      kind: 'cardGuide',
      id: 'card-guide',
      version: 1,
      owner: 'project owner',
      primarySource: 'agreements',
      links: [
        { id: 'agreements', label: 'Release-card agreement directory', url: 'https://juicefin.com/agreements/' },
        {
          id: 'cfpb-checklist',
          label: 'CFPB printable account checklist',
          url: 'https://files.consumerfinance.gov/f/documents/cfpb_your-money-your-goals_open-checking-savings_tool_2018-11.pdf',
        },
        { id: 'bank-on', label: 'Bank On directory of accounts', url: 'https://joinbankon.org/accounts/' },
      ],
      checked: checkedDate('card-guide'),
      status: 'currentGuidance',
      applicability: { state: null, county: null, facility: null, program: null, channels: [] },
      tier: 'maintainedGuide',
      withdrawn: false,
      defaultQuestion: 'How can I get my entire remaining balance without issuer fees?',
      intro: [
        'Use this page to ask your card company how to get the money left on a release card.',
        'It opens no account, closes no card and starts no transfer.',
        'Your own agreement decides what applies. A state or brand name does not.',
      ],
      asks: [
        'Which online, phone, mail, check, transfer or cash options apply to my card?',
        'What conditions apply before I use the card?',
        'What ID or address do they need from me?',
        'When does the money become usable?',
        'What third-party, travel or check-cashing costs could I face?',
      ],
      askNotes: [
        'Before you travel for a teller withdrawal, confirm that the branch accepts it, what it charges and what limits it sets.',
        'The name of the bank that issued a card does not show that you can walk in and get cash.',
      ],
      pending: [
        'A pending request, a transfer on its way or a check you cannot use yet adds no cash to what you can use today.',
        'A balance return is not income. Count the money only after it has really arrived and you have entered your balances again.',
        'After a card is frozen or closed, or after you ask for the balance back, check that the old card still works before you rely on it.',
        'This page does not recommend one order for taking money out. It does not promise a fee waiver.',
      ],
      bankIntro: [
        'A bank account is optional. It is separate from this site, and you do not need one for the basic help here.',
        'Compare three paths: keep an account you have, open one, or use a nonbank route you have checked.',
      ],
      bankTopics: [
        'What is the monthly fee, and what would waive it?',
        'Is there an opening deposit or a minimum balance?',
        'What are the ATM charges?',
        'What are the overdraft and not-enough-funds (NSF) fees?',
        'How can I get cash and checks, and are there holds on deposits?',
        'Which ID and proof of address do they accept?',
        'Is it open to me at a branch, online or without a phone?',
        'Does federal deposit insurance apply to the account?',
      ],
      bankNotes: [
        "A certified low-cost account may still charge for some uses. Approval is the institution's decision, and this page does not promise it.",
        'Show ID and address papers only to the institution. This site never asks for them.',
        'This page opens no account, closes no card and starts no transfer.',
      ],
      exampleIds: ['jpy8', 'release-pay'],
      bankLinks: ['cfpb-checklist', 'bank-on'],
    })
    expect(exampleRecord('jpy8')).toEqual({
      kind: 'cardExample',
      id: 'jpy8',
      version: 1,
      owner: 'project owner',
      primarySource: 'jpy8-agreement',
      links: [
        {
          id: 'jpy8-agreement',
          label: 'California-labeled card agreement, PDF',
          url: 'https://juicefin.com/wp-content/uploads/2025/12/JPY8-11122025-002.pdf',
        },
      ],
      checked: checkedDate('jpy8'),
      status: 'currentGuidance',
      applicability: {
        state: 'California',
        county: null,
        facility: null,
        program: 'JPY8',
        channels: ['phone', 'check', 'ach', 'teller'],
      },
      tier: 'maintainedGuide',
      withdrawn: false,
      programName: 'JPY8',
      issuer: 'JPay',
      scope: 'A California-labeled card agreement.',
      agreementId: 'JPY8',
      agreementVersion: null,
      agreementDate: null,
      provisions: [
        {
          heading: 'Before first use: declining the agreement',
          lines: [
            'Section one offers a mailed check for declining the agreement.',
            'You ask by phone before any card use, and you need a valid residential address.',
          ],
        },
        {
          heading: 'After cancellation: the remaining balance',
          lines: [
            'Section twenty-five separately provides a check for the remaining balance after cancellation, and says ACH may be an alternative.',
            'It is a different provision from the one above.',
          ],
        },
        {
          heading: 'Teller withdrawals',
          lines: [
            'The issuer fee is zero dollars. Third-party charges, branch acceptance and limits still need checking.',
            'This site has not verified any named branch or any way to request by mail.',
          ],
        },
      ],
      questions: [
        'Is this the agreement that came with my card?',
        'Have I used the card yet? The first choice depends on it.',
        'Which check applies to me: declining the agreement, or after cancellation?',
        'Do I have a valid residential address to give?',
        'What does a teller withdrawal cost at the actual branch, and what are its limits?',
      ],
    })
    expect(exampleRecord('release-pay')).toEqual({
      kind: 'cardExample',
      id: 'release-pay',
      version: 1,
      owner: 'project owner',
      primarySource: 'release-pay-site',
      links: [{ id: 'release-pay-site', label: 'Release Pay: official site', url: 'https://releasepay.com/' }],
      checked: checkedDate('release-pay'),
      status: 'currentGuidance',
      applicability: {
        state: null,
        county: null,
        facility: null,
        program: 'Release Pay',
        channels: ['online', 'phone', 'check', 'ach'],
      },
      tier: 'maintainedGuide',
      withdrawn: false,
      programName: 'Release Pay',
      issuer: 'Release Pay',
      scope: 'The Release Pay public website. This site has not matched it to any facility or state.',
      agreementId: null,
      agreementVersion: null,
      agreementDate: null,
      provisions: [
        {
          heading: 'How to ask for the balance',
          lines: [
            'The public site offers a check or an ACH transfer at no cost, online or by phone.',
            'A mailed check does not show that a request can be made by mail.',
          ],
        },
      ],
      questions: [
        'How would the money be delivered to me, by check or by ACH, and where would it go?',
        'Which bank would an ACH transfer need, and what bank details would I give?',
        'What will they ask me to confirm about who I am before they act on my request?',
        'How long is it from my request until the money is usable?',
      ],
    })
  })

  test('U2 no number but version, no digit outside JPY8, and no fee/rate/cents key', () => {
    const records = [guideRecord(), exampleRecord('jpy8'), exampleRecord('release-pay')]
    const skipTextKeys = new Set([
      'id',
      'version',
      'checked',
      'url',
      'link',
      'links',
      'primarySource',
      'owner',
      'kind',
      'status',
      'tier',
      'exampleIds',
      'bankLinks',
    ])
    const walk = (value: unknown, key: string): void => {
      if (typeof value === 'number') {
        expect(key).toBe('version')
      } else if (typeof value === 'string') {
        if (!skipTextKeys.has(key)) {
          expect(value.replaceAll(/jpy8/gi, ''), `${key}: ${value}`).not.toMatch(/\d/)
        }
      } else if (Array.isArray(value)) {
        for (const item of value) walk(item, key)
      } else if (typeof value === 'object' && value !== null) {
        for (const [childKey, child] of Object.entries(value)) {
          expect(childKey).not.toMatch(/fee|rate|cents/i)
          walk(child, childKey)
        }
      }
    }
    walk(records, '')
  })

  test('U3 sourceIndex, balanceSources and bank.links', () => {
    const view = asGuide(cardGuide('2026-12-02'))
    expect(view.sourceIndex.map((link) => link.id)).toEqual([
      'agreements',
      'cfpb-checklist',
      'bank-on',
      'jpy8-agreement',
      'release-pay-site',
    ])
    expect(view.balanceSources.map((link) => link.id)).toEqual(['agreements', 'jpy8-agreement', 'release-pay-site'])
    expect(view.bank.links.map((link) => link.id)).toEqual(['cfpb-checklist', 'bank-on'])
  })

  test('U4 example heads', () => {
    const view = asGuide(cardGuide('2026-12-02'))
    expect(view.examples[0]?.head.rows).toEqual([
      { label: 'Issuer named in the source', value: 'JPay' },
      { label: 'Scope', value: 'A California-labeled card agreement.' },
      { label: 'Agreement', value: 'JPY8. Version and date not recorded here.' },
      { label: 'Checked', value: longDate(checkedDate('jpy8')) },
    ])
    expect(view.examples[1]?.head.rows).toEqual([
      { label: 'Issuer named in the source', value: 'Release Pay' },
      {
        label: 'Scope',
        value: 'The Release Pay public website. This site has not matched it to any facility or state.',
      },
      { label: 'Agreement', value: 'Not named in the source this site uses.' },
      { label: 'Checked', value: longDate(checkedDate('release-pay')) },
    ])
  })

  test('U5 agreement value formatting across planted cases', () => {
    expect(agreementRowOf({ agreementId: null, agreementVersion: null, agreementDate: null })).toBe(
      'Not named in the source this site uses.',
    )
    expect(agreementRowOf({ agreementId: 'JPY8', agreementVersion: '2', agreementDate: '2025-11-12' })).toBe(
      'JPY8, version 2, dated November 12 2025.',
    )
    expect(agreementRowOf({ agreementId: 'JPY8', agreementVersion: '2', agreementDate: null })).toBe(
      'JPY8, version 2. Date not recorded here.',
    )
    expect(agreementRowOf({ agreementId: 'JPY8', agreementVersion: null, agreementDate: '2025-11-12' })).toBe(
      'JPY8, dated November 12 2025. Version not recorded here.',
    )
    expect(agreementRowOf({ agreementId: 'JPY8', agreementVersion: null, agreementDate: null })).toBe(
      'JPY8. Version and date not recorded here.',
    )
  })

  test('U6 stale example with conflict status shows staleFallback first', () => {
    const view = asGuide(cardGuide(firstStaleDay('jpy8'), withExample('jpy8', { status: 'conflict' })))
    expect(view.examples[0]).toMatchObject({ view: 'staleFallback' })
    expect(view.examples[0]).not.toHaveProperty('notice')
  })

  test('U7 withdrawn example is omitted from examples and sourceIndex', () => {
    const view = asGuide(cardGuide('2026-12-02', withExample('jpy8', { withdrawn: true })))
    expect(view.examples.map((example) => example.head.id)).toEqual(['release-pay'])
    expect(view.sourceIndex.map((link) => link.id)).not.toContain('jpy8-agreement')
    expect(view.balanceSources.map((link) => link.id)).toEqual(['agreements', 'release-pay-site'])
  })

  test('U8 withdrawn guide wins over stale and holds guide links alone', () => {
    const withdrawn = withGuide({ withdrawn: true })
    for (const day of ['2026-12-02', firstStaleDay('card-guide')]) {
      const view = cardGuide(day, withdrawn)
      expect(view).toMatchObject({ view: 'withdrawn', notice: guideWithdrawnNotice })
      expect(view?.sourceIndex.map((link) => link.id)).toEqual(['agreements', 'cfpb-checklist', 'bank-on'])
      expect(view).not.toHaveProperty('examples')
      expect(view).not.toHaveProperty('warning')
    }
  })

  test('U9 register with no guide returns null; guide with no examples keeps questions', () => {
    expect(cardGuide('2026-12-02', [])).toBeNull()
    const view = asGuide(cardGuide('2026-12-02', [guideRecord()]))
    expect(view.examples).toEqual([])
    expect(view.asks).toHaveLength(5)
  })

  test('U10 index exports and banned-phrase walk', () => {
    const names = Object.keys(content)
    for (const wanted of [
      'cardGuide',
      'isStale',
      'cardGuideTitle',
      'bankTitle',
      'questionMaxLength',
      'questionMaxLines',
      'printQuestions',
    ]) {
      expect(names).toContain(wanted)
    }
    expect(names).not.toContain('bannedPhrases')
    expect(names).not.toContain('findBannedPhrases')
    expect(names).not.toContain('cardGuideRecord')
    expect(names).not.toContain('jpy8Record')
    expect(names).not.toContain('releasePayRecord')
    for (const text of collectStrings(content)) expect(findBannedPhrases(text), text).toEqual([])
  })

  test('U11 missing example id is skipped by cardGuide', () => {
    const view = asGuide(cardGuide('2026-12-02', withGuide({ exampleIds: ['nope', 'release-pay'] })))
    expect(view.examples.map((example) => example.head.id)).toEqual(['release-pay'])
  })

  test('U12 a date before the checked date is current', () => {
    const view = asGuide(cardGuide('2026-11-20'))
    expect(view.warning).toBeNull()
    expect(view.examples.map((example) => ('provisions' in example ? 'detail' : 'other'))).toEqual(['detail', 'detail'])
  })

  test('U13 cardGuide with no register argument uses the shipped register', () => {
    expect(cardGuide('2026-12-02')).toEqual(cardGuide('2026-12-02', register))
  })
})

describe('card-evidence: V1 to V4', () => {
  test('V1 planted guide faults one at a time', () => {
    expect(validateRegister(withGuide({ exampleIds: ['nope'] }))).toEqual([
      { kind: 'exampleMissing', id: 'card-guide', exampleId: 'nope' },
    ])
    expect(validateRegister(withGuide({ exampleIds: ['jpy8', 'jpy8'] }))).toEqual([
      { kind: 'duplicateExample', id: 'card-guide', exampleId: 'jpy8' },
    ])
    const third: CardExampleRecord = { ...exampleRecord('jpy8'), id: 'third-example' }
    expect(kinds([...withGuide({ exampleIds: ['jpy8', 'release-pay', 'third-example'] }), third])).toEqual([
      'tooManyExamples',
    ])
    expect(kinds(withGuide({ bankLinks: ['nope'] }))).toEqual(['linkMissing'])
    expect(kinds(withGuide({ tier: 'entryOnly' }))).toEqual(['tierStatusMismatch'])
    expect(kinds(withGuide({ status: 'directoryEntry' }))).toEqual(['tierStatusMismatch'])
    expect(kinds(withGuide({ asks: [] }))).toEqual(['emptyText'])
    expect(kinds(withGuide({ defaultQuestion: '  ' }))).toEqual(['emptyText'])
    expect(kinds(withGuide({ pending: [''] }))).toEqual(['emptyText'])
  })

  test('V2 planted example faults one at a time', () => {
    expect(kinds(withExample('jpy8', { status: 'directoryEntry' }))).toEqual(['exampleStatus'])
    expect(kinds(withExample('jpy8', { status: 'conflict' }))).toEqual([])
    expect(kinds(withExample('jpy8', { tier: 'entryOnly' }))).toEqual(['tierStatusMismatch'])
    expect(kinds(withExample('jpy8', { agreementDate: '2026-02-30' }))).toEqual(['badAgreementDate'])
    expect(kinds(withExample('jpy8', { agreementDate: '2025-11-12' }))).toEqual([])
    expect(kinds(withExample('jpy8', { questions: [] }))).toEqual(['emptyText'])
    expect(kinds(withExample('jpy8', { provisions: [] }))).toEqual(['emptyText'])
    expect(
      kinds(
        withExample('jpy8', {
          provisions: [{ heading: 'A', lines: ['  '] }],
        }),
      ),
    ).toEqual(['emptyText'])
    expect(kinds(withExample('jpy8', { issuer: ' ' }))).toEqual(['emptyText'])
    expect(kinds(withExample('jpy8', { agreementVersion: '  ' }))).toEqual(['emptyText'])
    expect(kinds(withExample('jpy8', { primarySource: 'nope' }))).toEqual(['primarySourceMissing'])
  })

  test('V3 shared rules on card records', () => {
    expect(kinds([...register, guideRecord()])).toEqual(['duplicateId'])
    expect(
      kinds(
        withExample('release-pay', {
          links: [{ id: 'release-pay-site', label: 'Release Pay', url: 'http://releasepay.com/' }],
        }),
      ),
    ).toEqual(['badUrl'])
    expect(
      kinds(
        withExample('release-pay', {
          links: [{ id: 'release-pay-site', label: 'Release Pay', url: 'https://releasepay.com/?a=1' }],
        }),
      ),
    ).toEqual(['badUrl'])
    const colliding: CardExampleRecord = { ...exampleRecord('jpy8'), id: 'card-guide' }
    expect(kinds([guideRecord(), colliding])).toContain('duplicateId')
  })

  test('V4 checkContent on the shipped register', () => {
    expect(register).toHaveLength(72)
    const latestChecked =
      register
        .map((record) => record.checked)
        .toSorted()
        .at(-1) ?? '2026-12-11'
    expect(checkContent(latestChecked)).toEqual([])
    const cardIds = ['card-guide', 'jpy8', 'release-pay'] as const
    for (const id of cardIds) {
      expect(checkContent(lastCurrentDay(id)).filter((problem) => problem.id === id)).toEqual([])
      expect(checkContent(firstStaleDay(id)).filter((problem) => problem.id === id)).toEqual([
        { kind: 'stale', id, checked: checkedDate(id), daysOld: 31 },
      ])
    }
    expect(checkContent('2026-11-20')).toEqual(register.map((record) => ({ kind: 'checkedAfterToday', id: record.id })))
    expect(
      checkContent(firstStaleDay('card-guide'), withGuide({ withdrawn: true })).filter(
        (problem) => problem.id === 'card-guide',
      ),
    ).toEqual([])
  })
})
