// src/ui/screens/start/start.tsx
import { useMemo, useState, type ReactElement } from 'react'
import { creditStartWords } from '../../../packages/content/index'
import { toForecastInput } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { Tag } from '../../parts/eyebrow'
import surface from '../../parts/surface.module.css'
import { Icon } from '../credit/icons'
import { growing, growInto } from '../../motion/grow-into'
import { helpAttr, type TargetId } from '../../wren/targets'
import { useEntryDraft, useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { screens } from '../../shell/screens'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { creditDoorPicture, moneyDoorPicture } from './door-picture'
import styles from './start.module.css'
import { SIGN_UP_LABEL, SIGN_UP_NOTE, SIGN_UP_TAG } from './signup-words'
import { startEntries, targetOf, visibleEntries, type StartEntry } from './start-entries'

/** The two entries drawn as doors. Every other entry is a quiet line under them, in list order, with food the first of them. */
const DOORS = ['money', 'credit']

/** The things on this screen Wren points at (ticket 58): the entries that have a written answer. */
const HELP: Readonly<Record<string, TargetId>> = {
  money: 'start-money',
  food: 'start-food',
  continue: 'start-continue',
  example: 'start-example',
  'blank-sheet': 'start-blank-sheet',
}

/** The attribute that marks an entry's button for Wren, or nothing. */
function helpOf(id: string): { 'data-help'?: TargetId } {
  const target = HELP[id]
  return target === undefined ? {} : helpAttr(target)
}

/** The line at the foot of each door, as the mockup writes it. The line and its arrow are for the eye: the button is
 *  named by the door's heading, and the picture above the line is hidden too. */
const DOOR_FOOT: Record<string, string> = { money: 'Start with my money', credit: creditStartWords.doorFoot }

/** The money door's picture, for the eye alone and hidden from assistive technology: Dana's own December calendar, three
 *  weeks of it, with the figures the example shows and its last four days hatched, under the tag that says it is
 *  fictional. */
function MoneyArt(): ReactElement {
  const picture = useMemo(() => moneyDoorPicture(), [])
  return (
    <div className={`${styles.art} ${styles.mono}`} aria-hidden="true">
      <span className={styles.artTag}>
        <Tag>{picture.tag}</Tag>
      </span>
      <div className={styles.month}>{picture.title}</div>
      <div className={styles.calendar}>
        {picture.cells.map((cell, index) => (
          <span key={index} className={styles[cell.kind]}>
            {cell.figure}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The credit door's picture, hidden in the same way: the first question of the section as a small card, three of its live
 *  choices as pills and "and more", under a tag that says it is a sample. A withdrawn route is never a pill. */
function CreditArt(): ReactElement {
  const picture = useMemo(() => creditDoorPicture(), [])
  return (
    <div className={`${styles.art} ${styles.question}`} aria-hidden="true">
      <span className={styles.artTag}>
        <Tag>{picture.tag}</Tag>
      </span>
      <div className={styles.questionLine}>{picture.question}</div>
      {picture.pills.map((pill) => (
        <div key={pill} className={styles.pill}>
          <span className={styles.pillDot} />
          <span className={styles.pillLabel}>{pill}</span>
        </div>
      ))}
      {picture.more === null ? null : (
        <div className={`${styles.pill} ${styles.pillMore}`}>
          <span className={`${styles.pillDot} ${styles.pillDotMore}`} />
          <span className={styles.pillLabel}>{picture.more}</span>
        </div>
      )}
    </div>
  )
}

export function Start(): ReactElement {
  const navigate = useNavigate()
  const { session } = useSession()
  const enterDraft = useEntryDraft()
  const memory = useMemory()
  const entries = visibleEntries(startEntries, screens, memory)
  const doors = entries.filter((entry) => DOORS.includes(entry.id))
  const quiet = entries.filter((entry) => !DOORS.includes(entry.id))
  // Sign up (ticket 61, stage 3e): a button that shows a note, and nothing else. It keeps no state beyond whether the note is open.
  const [signUpOpen, setSignUpOpen] = useState(false)
  const open = (entry: StartEntry): void =>
    navigate(targetOf(entry, session, screens, enterDraft.read() !== null), entry.subject)
  // A door grows into the window as the screen changes (ticket 62, stage 3): the screen changes at once, under the growth, and a
  // press while it runs does not navigate again. The door's box is read before the screen changes.
  const openDoor = (entry: StartEntry, door: HTMLElement | null): void => {
    if (growing()) return
    if (door !== null) growInto(door, entry.id === 'money' ? 'primary' : 'card')
    open(entry)
  }
  return (
    <>
      <div className={styles.hero}>
        <ScreenHeading>What do you need today?</ScreenHeading>
        <p className={styles.purpose}>No account, personal phone or AI needed.</p>
        <p className={styles.intro}>
          Nothing you type is saved. Closing or reloading this page loses your work, so print or copy what you need
          before you leave.
        </p>
      </div>
      {doors.length > 0 ? (
        <ul className={styles.doors}>
          {doors.map((entry) => (
            <li
              key={entry.id}
              className={`${surface.raised} ${styles.door}${entry.id === 'money' ? ` ${styles.lead}` : ''}`}
            >
              <h2 className={styles.doorHeading}>
                <button
                  type="button"
                  className={styles.doorButton}
                  aria-describedby={`start-${entry.id}-note`}
                  {...helpOf(entry.id)}
                  onClick={(event) => openDoor(entry, event.currentTarget.closest('li'))}
                >
                  {entry.label}
                </button>
              </h2>
              <p id={`start-${entry.id}-note`} className={styles.doorNote}>
                {entry.description}
              </p>
              {entry.id === 'money' ? <MoneyArt /> : <CreditArt />}
              <span className={styles.go} aria-hidden="true">
                {DOOR_FOOT[entry.id]} &rarr;
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className={styles.quiet}>
        {quiet.map((entry) => (
          <li key={entry.id} className={styles.quietItem}>
            <button
              type="button"
              className={styles.quietButton}
              aria-describedby={`start-${entry.id}-note`}
              {...helpOf(entry.id)}
              onClick={() => open(entry)}
            >
              {entry.id === 'food' ? <Icon name="plate" className={styles.quietIcon} /> : null}
              {entry.label}
            </button>
            <span id={`start-${entry.id}-note`} className={styles.quietNote}>
              {entry.description}
            </span>
          </li>
        ))}
        <li className={`${styles.quietItem} screen-only`}>
          <button
            type="button"
            className={styles.quietButton}
            aria-expanded={signUpOpen}
            aria-controls="start-sign-up-note"
            aria-describedby="start-sign-up-tag"
            onClick={() => setSignUpOpen((now) => !now)}
          >
            {SIGN_UP_LABEL}
          </button>
          <span id="start-sign-up-tag" className={styles.signUpTag}>
            <Tag>{SIGN_UP_TAG}</Tag>
          </span>
        </li>
      </ul>
      <output id="start-sign-up-note" className={`${styles.signUpStatus} screen-only`}>
        {signUpOpen ? <span className={styles.signUpNote}>{SIGN_UP_NOTE}</span> : null}
      </output>
      {toForecastInput(session) === null ? null : (
        <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
          Back to my money picture
        </button>
      )}
    </>
  )
}
