// src/packages/content/banned-phrases.test.ts
// The banned-phrase test: rows B1 to B15 and B17.
import { describe, expect, test } from 'vite-plus/test'
import { bannedPhrases, findBannedPhrases } from './banned-phrases.ts'
import * as content from './index.ts'

const ids = (text: string) => findBannedPhrases(text).map((finding) => finding.id)

const SKIPPED_KEYS = ['id', 'url', 'primarySource', 'kind', 'status', 'tier', 'checked', 'owner', 'view']

/** Walks a value through arrays and objects. Skips functions and the keys that hold no wording. */
export function collectStrings(value: unknown, key = ''): string[] {
  if (typeof value === 'function') return []
  if (SKIPPED_KEYS.includes(key)) return []
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) {
    // link and links hold ids when their entries are strings.
    if ((key === 'link' || key === 'links') && value.every((item) => typeof item === 'string')) return []
    return value.flatMap((item) => collectStrings(item, key))
  }
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([childKey, child]) => collectStrings(child, childKey))
  }
  return []
}

describe('findBannedPhrases', () => {
  test('B1 eligibility', () => {
    expect(ids('You are eligible for food help.')).toEqual(['B01'])
    expect(ids('You may qualify.')).toEqual(['B02'])
  })
  test('B2 approval', () => {
    expect(ids('Your request will be approved.')).toEqual(['B03'])
    expect(ids('This is guaranteed approval.')).toEqual(['B04', 'B05'])
  })
  test('B3 guarantee', () => {
    expect(ids('Help is guaranteed.')).toEqual(['B05'])
  })
  test('B4 fee waiver', () => {
    expect(ids('The fee will be waived.')).toEqual(['B06'])
  })
  test('B5 accepted', () => {
    expect(ids('Your application has been accepted.')).toEqual(['B07'])
    expect(ids('Successfully submitted.')).toEqual(['B07'])
  })
  test('B6 filed for you', () => {
    expect(ids('You have applied.')).toEqual(['B08'])
    expect(ids('It is filed for you.')).toEqual(['B08'])
  })
  test('B7 savings', () => {
    expect(ids('You save $37.')).toEqual(['B09'])
    expect(ids('Money saved by waiting.')).toEqual(['B09'])
  })
  test('B8 safe', () => {
    expect(ids('Your plan is safe.')).toEqual(['B10'])
    expect(ids('It is safe to wait.')).toEqual(['B10'])
  })
  test('B9 forgiveness', () => {
    expect(ids('The rest is forgiven.')).toEqual(['B11'])
  })
  test('B10 acknowledging a debt', () => {
    expect(ids('Acknowledge the debt in writing.')).toEqual(['B12'])
    expect(ids('Agree that you owe it.')).toEqual(['B12'])
  })
  test('B11 paying a collector', () => {
    expect(ids('Pay the collector first.')).toEqual(['B13'])
    expect(ids('Make a payment on the debt.')).toEqual(['B13'])
  })
  test('B12 a negation ahead of the match allows it', () => {
    for (const text of [
      'Help is not guaranteed.',
      'Submitted does not mean accepted.',
      'A lower minimum is not forgiveness.',
      'No stock, appointment, delivery or acceptance is guaranteed.',
      'This is a partial list of needs, not an all-clear result.',
    ]) {
      expect(findBannedPhrases(text)).toEqual([])
    }
  })
  test('B13 a negation in an earlier sentence allows nothing', () => {
    expect(ids('This is not income. You are eligible.')).toEqual(['B01'])
  })
  test('B14 the agency line and the filing line stand', () => {
    expect(findBannedPhrases('The agency decides eligibility and timing. This site does not.')).toEqual([])
    expect(findBannedPhrases('Opening a link is not filing.')).toEqual([])
  })
  test('and or but between the negation and the match removes the excuse', () => {
    expect(ids('No account needed and you are eligible.')).toEqual(['B01'])
    expect(ids('Not a loan but you may qualify.')).toEqual(['B02'])
    expect(ids('No account needed and not guaranteed.')).toEqual([])
    expect(ids('No stock, appointment, delivery or acceptance is guaranteed.')).toEqual([])
  })
  test('a curly apostrophe is read as a straight one', () => {
    expect(ids('You\u2019re eligible.')).toEqual(['B01'])
    expect(ids('You\u2019ve applied.')).toEqual(['B08'])
    expect(findBannedPhrases('This isn\u2019t guaranteed.')).toEqual([])
  })
  test('the list holds the thirteen patterns', () => {
    expect(bannedPhrases.map((phrase) => phrase.id)).toEqual(
      Array.from({ length: 13 }, (_, index) => `B${String(index + 1).padStart(2, '0')}`),
    )
  })
})

describe('the walk', () => {
  test('B15 finds nothing in the content package', () => {
    const strings = collectStrings(content)
    expect(strings.length).toBeGreaterThan(30)
    for (const text of strings) expect(findBannedPhrases(text)).toEqual([])
  })
  test('B15 the walk reaches the California strings and records', () => {
    const strings = collectStrings(content)
    const wanted = [
      "For other ways, check the county's CalFresh page:",
      "For other ways, find your county's office on the state's county list:",
      "This county's own phone, mail, fax and office details are not in our checked list.",
      "This county's page does not say how to send proof. Ask the county how it takes proof.",
      'Our check of this county used a copy of its page, not the live page. Confirm before you travel or send papers.',
      'California CalFresh line',
      'The county decides eligibility and timing.',
      'Opening a link is not applying.',
      'If the county asks for proof',
      'Show the options',
      'Enter your ZIP code to see the official ways to apply.',
      'Stays on this device. Nothing is kept or sent.',
      'Which county do you live in?',
      'ZIP code {zip} is not in the California list.',
      'This page covers California only. Choose your county from the list above to see the ways to apply. Living somewhere else? Use Choose a different place.',
      'Not your county? Choose another',
      'You chose this county',
      '(510) 272-3663, to apply by phone or request a mail-in application',
    ]
    for (const text of wanted) {
      expect(strings).toContain(text)
      expect(findBannedPhrases(text)).toEqual([])
    }
  })
  test('B17 a banned sentence under lines is found and under url is skipped', () => {
    const sentence = 'You are eligible for food help.'
    const strings = collectStrings({ lines: [sentence], url: sentence })
    expect(strings).toEqual([sentence])
    expect(strings.flatMap((text) => findBannedPhrases(text))).toHaveLength(1)
  })
})
