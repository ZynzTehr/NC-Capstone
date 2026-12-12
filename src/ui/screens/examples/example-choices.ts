import type { ExampleId } from '../../../packages/domain'

export const CHOICES: { example: ExampleId; label: string; line: string }[] = [
  {
    example: 'dana',
    label: "Load Dana's example",
    line: 'Dana has $0 cash and $4,000 on a release card. A deposit, monthly rent, an $8.99 monthly card fee, a prepaid phone, state ID, work clothes, food and transit have to last 45 days.',
  },
  {
    example: 'john',
    label: "Load John's example",
    line: 'John has $140 cash and $38 on a release card. Food, bus, a prepaid phone and a family contribution have to last 14 days.',
  },
  {
    example: 'renee',
    label: "Load Renee's example",
    line: 'Renee has $150 cash and no card. Daily essentials and a $40 credit card minimum on Day 9 have to last 14 days.',
  },
  {
    example: 'alma',
    label: "Load Alma's example",
    line: 'Alma has $80 cash and no card. Food and a phone bill have to last 14 days, and a job pay is expected on Day 10.',
  },
  {
    example: 'tomas',
    label: "Load Tomas's example",
    line: 'Tomas has $180 cash and no card. Food and five one-off costs, three of them on Day 5, have to last 14 days.',
  },
  {
    example: 'wendell',
    label: "Load Wendell's example",
    line: 'Wendell has no cash, $200 in checking that he counts and $300 in savings that he does not. Food and a bus cost have to last 14 days, and his pay is expected every week by direct deposit.',
  },
  {
    example: 'noor',
    label: "Load Noor's example",
    line: 'Noor has $650 cash and no card. Food, a monthly phone bill and monthly rent have to last 45 days.',
  },
  {
    example: 'lena',
    label: "Load Lena's example",
    line: 'Lena has $30 cash and $140 on a release card. She takes $90 out on Day 2 for a $2 fee, and food and a phone bill have to last 14 days. Her cash runs short first.',
  },
  {
    example: 'gus',
    label: "Load Gus's example",
    line: 'Gus has $60 cash and $40 on a release card he is not sure he can use. Food, a phone bill whose amount he does not know, a cost with no date and a rent due on Day 28 are on his list.',
  },
]
