// src/ui/wren/answers/start.ts
// The entries of ticket 58's Answers tables for Start. Words only: no figure, no date, no outside rule.
import type { Entry } from './types'

export const START_ENTRIES: readonly Entry[] = [
  {
    id: 'W06',
    screens: ['start'],
    chip: 'What does Work on my money do?',
    answer: [
      'It asks a few plain questions about the money you have and the costs you list. Then it shows your days on a calendar.',
      'You can skip the questions and type it all in yourself.',
    ],
    callout: 'Start here to look at your money.',
    target: 'start-money',
    keywords: ['work on my money', 'money', 'begin', 'first step', 'usable', 'how much do i have', 'calendar'],
    names: [],
  },
  {
    id: 'W07',
    screens: ['start'],
    chip: 'What does Start food assistance do?',
    answer: [
      'It lists places where you can apply for food assistance. You pick yours and it shows the official ways to apply. No money questions are asked.',
      'Opening a link is not applying.',
    ],
    callout: 'Start here for food assistance.',
    target: 'start-food',
    keywords: [
      'start food assistance',
      'food assistance',
      'apply for food',
      'food help',
      'snap',
      'calfresh',
      'food stamps',
    ],
    names: [],
  },
  {
    id: 'W08',
    screens: ['start'],
    chip: 'What is Continue my work?',
    answer: [
      'If you have a sheet this site printed for you, type its numbered values in here. The page then picks up where the sheet left off.',
      'The site does not keep your work, so the sheet is how you continue.',
    ],
    callout: 'Use this with a printed sheet.',
    target: 'start-continue',
    keywords: ['continue', 'continue my work', 'come back', 'printed sheet', 'pick up', 'resume', 'lost my work'],
    names: [],
  },
  {
    id: 'W09',
    screens: ['start', 'examples'],
    chip: 'What is the fictional example?',
    answer: [
      'Try a fictional example shows two made-up people with made-up money. You can look at every page before you type your own.',
      'It is never about you.',
    ],
    callout: 'See made-up people here.',
    target: { start: 'start-example' },
    keywords: ['example', 'fictional', 'made up', 'demo', 'sample', 'practice', 'dana', 'renee'],
    names: ['Try a fictional example'],
  },
  {
    id: 'W10',
    screens: ['start'],
    chip: 'What is the blank week sheet?',
    answer: ['A paper sheet with empty boxes. Print it and fill it in by hand. Nothing is typed into this site.'],
    callout: 'Print a blank sheet here.',
    target: 'start-blank-sheet',
    keywords: ['blank sheet', 'blank', 'print', 'paper', 'by hand', 'no computer', 'blank week sheet'],
    names: [],
  },
]
