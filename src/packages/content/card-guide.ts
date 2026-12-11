// src/packages/content/card-guide.ts
import {
  agreementMissing,
  agreementNotNamed,
  exampleNotices,
  exampleRowLabels,
  guideWithdrawnNotice,
  staleExampleWarning,
  staleGuideWarning,
} from './card-guide-strings.ts'
import { isStale, longDate } from './dates.ts'
import { linkOf, sourceIndexOf } from './links.ts'
import { register } from './register.ts'
import { checkedLine } from './strings.ts'
import type {
  CardExampleRecord,
  CardGuideRecord,
  CardGuideView,
  ContentDate,
  ExampleHead,
  ExampleView,
  GuideHead,
  OfficialLink,
  Register,
} from './types.ts'

const withDate = (template: string, checked: ContentDate): string => template.replace('{date}', longDate(checked))

function agreementValue(record: CardExampleRecord): string {
  if (record.agreementId === null) return agreementNotNamed
  let text = record.agreementId
  if (record.agreementVersion !== null) text += `, version ${record.agreementVersion}`
  if (record.agreementDate !== null) text += `, dated ${longDate(record.agreementDate)}`
  if (record.agreementVersion !== null && record.agreementDate !== null) return `${text}.`
  if (record.agreementVersion === null && record.agreementDate === null) return `${text}. ${agreementMissing.both}`
  if (record.agreementVersion === null) return `${text}. ${agreementMissing.version}`
  return `${text}. ${agreementMissing.date}`
}

function exampleHeadOf(record: CardExampleRecord): ExampleHead {
  return {
    id: record.id,
    version: record.version,
    title: record.programName,
    rows: [
      { label: exampleRowLabels.issuer, value: record.issuer },
      { label: exampleRowLabels.scope, value: record.scope },
      { label: exampleRowLabels.agreement, value: agreementValue(record) },
      { label: exampleRowLabels.checked, value: longDate(record.checked) },
    ],
    status: record.status,
    checked: record.checked,
  }
}

function exampleViewOf(record: CardExampleRecord, today: ContentDate): ExampleView {
  const head = exampleHeadOf(record)
  const source = linkOf(record, record.primarySource)
  if (isStale(record.checked, today)) {
    return { view: 'staleFallback', head, warning: withDate(staleExampleWarning, record.checked), source }
  }
  if (record.status !== 'currentGuidance') {
    return { view: 'questionsOnly', head, notice: exampleNotices[record.status], questions: record.questions, source }
  }
  return { view: 'detail', head, provisions: record.provisions, questions: record.questions, source }
}

function uniqueLinks(links: OfficialLink[]): OfficialLink[] {
  const seen = new Set<string>()
  const result: OfficialLink[] = []
  for (const link of links) {
    if (seen.has(link.url)) continue
    seen.add(link.url)
    result.push(link)
  }
  return result
}

function guideHeadOf(record: CardGuideRecord): GuideHead {
  return {
    id: record.id,
    version: record.version,
    status: record.status,
    checked: record.checked,
    checkedLine: withDate(checkedLine, record.checked),
  }
}

/** The release-card and banking guide view for a date, or null when the register holds no guide record. */
export function cardGuide(today: ContentDate, from: Register = register): CardGuideView | null {
  const record = from.find((candidate): candidate is CardGuideRecord => candidate.kind === 'cardGuide')
  if (record === undefined) return null
  const head = guideHeadOf(record)
  const ownSources = sourceIndexOf(record)
  if (record.withdrawn) return { view: 'withdrawn', head, notice: guideWithdrawnNotice, sourceIndex: ownSources }

  const examples: ExampleView[] = []
  for (const exampleId of record.exampleIds) {
    const found = from.find(
      (candidate): candidate is CardExampleRecord => candidate.kind === 'cardExample' && candidate.id === exampleId,
    )
    if (found === undefined || found.withdrawn) continue
    examples.push(exampleViewOf(found, today))
  }
  const exampleSources = examples.map((example) => example.source)
  const primary = linkOf(record, record.primarySource)
  return {
    view: 'guide',
    head,
    warning: isStale(record.checked, today) ? withDate(staleGuideWarning, record.checked) : null,
    intro: record.intro,
    defaultQuestion: record.defaultQuestion,
    asks: record.asks,
    askNotes: record.askNotes,
    examples,
    pending: record.pending,
    bank: {
      intro: record.bankIntro,
      topics: record.bankTopics,
      notes: record.bankNotes,
      links: record.bankLinks.map((linkId) => linkOf(record, linkId)),
    },
    balanceSources: uniqueLinks([primary, ...exampleSources]),
    sourceIndex: uniqueLinks([...ownSources, ...exampleSources]),
  }
}
