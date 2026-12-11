// src/packages/sheets/card-guide.ts
import {
  aboutGuideHeading,
  asksHeading,
  balanceSectionHeading,
  bankHeading,
  bankSectionHeading,
  bankTitle,
  cardGuideTitle,
  exampleHeadingPrefix,
  exampleQuestionsHeading,
  pendingHeading,
  questionMaxLength,
  questionRowLabel,
  sourcesHeading,
  toldLabel,
  type CardGuideView,
  type ExampleView,
  type OfficialLink,
} from '../content/index'
import type { Block, ContentVersion, SheetModel, SheetSection } from './types'

export type GuidePart = 'balance' | 'bank'
/** `content` is the view `cardGuide` returned. */
export type GuideInput = { content: CardGuideView; question: string }

const paragraph = (text: string): Block => ({ kind: 'paragraph', text })
const headingBlock = (heading: string): Block => ({ kind: 'fields', heading, rows: [] })
const sourceBlock = (link: OfficialLink): Block => ({ kind: 'source', label: link.label, url: link.url })
const section = (id: string, heading: string, blocks: Block[]): SheetSection => ({
  id,
  heading,
  boxed: false,
  copyByHand: false,
  blocks,
})

/** Collapses runs of white space to one space, trims, caps at questionMaxLength, and trims the end again. */
export function printedQuestion(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, questionMaxLength).trimEnd()
}

export function balanceQuestionsSection(guide: CardGuideView, question: string, withChecked: boolean): SheetSection {
  if (!('defaultQuestion' in guide)) {
    return section('balanceReturnQuestions', balanceSectionHeading, [
      paragraph(guide.head.checkedLine),
      paragraph(guide.notice),
    ])
  }
  const blocks: Block[] = []
  if (withChecked) {
    blocks.push(paragraph(guide.head.checkedLine))
    if (guide.warning !== null) blocks.push(paragraph(guide.warning))
  }
  const text = printedQuestion(question)
  if (text !== '') {
    blocks.push({
      kind: 'fields',
      heading: null,
      rows: [{ label: questionRowLabel, hint: null, cell: { kind: 'text', text } }],
    })
  } else {
    blocks.push({ kind: 'writeIn', label: questionRowLabel, lines: 2 })
  }
  blocks.push(headingBlock(asksHeading), { kind: 'checklist', items: guide.asks })
  for (const line of guide.askNotes) blocks.push(paragraph(line))
  const directory = guide.balanceSources[0]
  if (directory !== undefined) blocks.push(sourceBlock(directory))
  blocks.push({ kind: 'writeIn', label: toldLabel, lines: 3 })
  return section('balanceReturnQuestions', balanceSectionHeading, blocks)
}

export function bankQuestionsSection(guide: CardGuideView, withChecked: boolean): SheetSection {
  if (!('defaultQuestion' in guide)) {
    return section('bankingQuestions', bankSectionHeading, [paragraph(guide.head.checkedLine), paragraph(guide.notice)])
  }
  const blocks: Block[] = []
  if (withChecked) {
    blocks.push(paragraph(guide.head.checkedLine))
    if (guide.warning !== null) blocks.push(paragraph(guide.warning))
  }
  for (const line of guide.bank.intro) blocks.push(paragraph(line))
  blocks.push(headingBlock(bankHeading), { kind: 'checklist', items: guide.bank.topics })
  for (const line of guide.bank.notes) blocks.push(paragraph(line))
  for (const link of guide.bank.links) blocks.push(sourceBlock(link))
  blocks.push({ kind: 'writeIn', label: toldLabel, lines: 1 })
  return section('bankingQuestions', bankSectionHeading, blocks)
}

function exampleSection(example: ExampleView): SheetSection {
  const blocks: Block[] = [
    {
      kind: 'fields',
      heading: null,
      rows: example.head.rows.map((entry) => ({
        label: entry.label,
        hint: null,
        cell: { kind: 'text', text: entry.value },
      })),
    },
  ]
  if ('provisions' in example) {
    for (const provision of example.provisions) {
      blocks.push(headingBlock(provision.heading))
      for (const line of provision.lines) blocks.push(paragraph(line))
    }
    blocks.push(
      headingBlock(exampleQuestionsHeading),
      { kind: 'checklist', items: example.questions },
      sourceBlock(example.source),
    )
  } else if ('notice' in example) {
    blocks.push(
      paragraph(example.notice),
      headingBlock(exampleQuestionsHeading),
      { kind: 'checklist', items: example.questions },
      sourceBlock(example.source),
    )
  } else {
    blocks.push(paragraph(example.warning), sourceBlock(example.source))
  }
  return section(`example-${example.head.id}`, `${exampleHeadingPrefix}${example.head.title}`, blocks)
}

export function cardGuideSheet(
  guide: CardGuideView,
  part: GuidePart,
  question: string,
  input: { siteUrl: string; printDate: string },
): SheetModel {
  const title = part === 'balance' ? cardGuideTitle : bankTitle
  const ownVersion: ContentVersion = { id: guide.head.id, version: guide.head.version }
  if (!('defaultQuestion' in guide)) {
    return {
      kind: 'cardGuide',
      title,
      fictional: false,
      footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions: [ownVersion] },
      pages: null,
      sections: [
        section('intro', aboutGuideHeading, [paragraph(guide.head.checkedLine), paragraph(guide.notice)]),
        section('sources', sourcesHeading, guide.sourceIndex.map(sourceBlock)),
      ],
    }
  }
  if (part === 'bank') {
    return {
      kind: 'cardGuide',
      title,
      fictional: false,
      footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions: [ownVersion] },
      pages: null,
      sections: [bankQuestionsSection(guide, true)],
    }
  }
  const introBlocks: Block[] = [
    paragraph(guide.head.checkedLine),
    ...(guide.warning === null ? [] : [paragraph(guide.warning)]),
    ...guide.intro.map(paragraph),
  ]
  const versions: ContentVersion[] = [
    ownVersion,
    ...guide.examples.map((example) => ({ id: example.head.id, version: example.head.version })),
  ]
  return {
    kind: 'cardGuide',
    title,
    fictional: false,
    footer: { siteUrl: input.siteUrl, printDate: input.printDate, versions },
    pages: null,
    sections: [
      section('intro', aboutGuideHeading, introBlocks),
      balanceQuestionsSection(guide, question, false),
      ...guide.examples.map(exampleSection),
      section('pending', pendingHeading, guide.pending.map(paragraph)),
    ],
  }
}
