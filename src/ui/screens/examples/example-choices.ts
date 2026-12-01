import type { ExampleId } from '../../../packages/domain'

export const CHOICES: { example: ExampleId; label: string; line: string }[] = [
  {
    example: 'dana',
    label: "Load Dana's example",
    line: 'Dana has $140 cash and $38 on a release card. Food, bus, a contact cost and a family contribution have to last 14 days.',
  },
  {
    example: 'renee',
    label: "Load Renee's example",
    line: 'Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.',
  },
]
