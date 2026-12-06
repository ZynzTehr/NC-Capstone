// src/ui/screens/about/about.tsx
import type { ReactElement } from 'react'
import { howLongCounting } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import surface from '../../parts/surface.module.css'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import styles from './about.module.css'

const SECTIONS: { heading: string; lines: string[] }[] = [
  {
    heading: 'What this site does not do',
    lines: [
      'It does not move money or make payments.',
      'It does not file, sign or submit an application for you.',
      'It does not negotiate with anyone for you.',
      'It does not decide whether you are eligible for anything, and it does not promise help.',
      'It does not rank legal obligations or interpret court orders.',
      'It uses no AI.',
    ],
  },
  {
    heading: 'What happens to what you type',
    lines: [
      'There is no account and no sign-in.',
      "What you type stays in this browser tab's memory. It is not saved and it is not sent anywhere.",
      'Closing or reloading this page loses your work. Paper is the way to keep it.',
      'Official sites open in a new tab. They receive only what you type there yourself.',
      'The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.',
    ],
  },
  {
    heading: 'What to keep off this site',
    lines: [
      'The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.',
      'Memory is not a vault. A shared computer or a shared printer can show your work to someone else.',
    ],
  },
  {
    heading: 'How days are counted',
    lines: [howLongCounting],
  },
  {
    heading: 'ZIP codes',
    lines: [
      'The ZIP list comes from US Census areas. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line. If yours is missing or looks wrong, choose your county from the list.',
      "The list is built from the US Census Bureau's 2020 ZCTA to County Relationship File. A ZIP code is not an address. The one you type stays on this device.",
    ],
  },
]

export function About(): ReactElement {
  const navigate = useNavigate()
  return (
    <>
      <ScreenHeading>About and limits</ScreenHeading>
      <hr className={styles.rule} aria-hidden="true" />
      {SECTIONS.map((section) => (
        <section key={section.heading} className={`${surface.card} ${styles.part}`}>
          <h2>{section.heading}</h2>
          <ul>
            {section.lines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ))}
      <button type="button" className={controls.primary} onClick={() => navigate('start')}>
        Back to start
      </button>
    </>
  )
}
