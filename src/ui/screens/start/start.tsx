// src/ui/screens/start/start.tsx
import { useMemo, type ReactElement } from 'react'
import { toForecastInput } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { Tag } from '../../parts/eyebrow'
import surface from '../../parts/surface.module.css'
import { useEntryDraft } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { screens } from '../../shell/screens'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import { FOOD_DOOR_LINES, moneyDoorPicture } from './door-picture'
import styles from './start.module.css'
import { startEntries, targetOf, visibleEntries, type StartEntry } from './start-entries'

/** The two entries drawn as doors. Every other entry is a quiet line under them, in list order. */
const DOORS = ['money', 'food']

/** The line at the foot of each door, as the mockup writes it. The line and its arrow are for the eye: the button is
 *  named by the door's heading, and the picture above the line is hidden too. */
const DOOR_FOOT: Record<string, string> = { money: 'Start with my money', food: 'See the ways to apply' }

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

/** The food door's picture, hidden in the same way: a route of two numbered steps and a third set apart, under a tag. */
function FoodArt(): ReactElement {
  const [first, second, apart] = FOOD_DOOR_LINES
  return (
    <div className={`${styles.art} ${styles.route}`} aria-hidden="true">
      <span className={styles.artTag}>
        <Tag>SAMPLE</Tag>
      </span>
      <span className={styles.stop}>
        <span className={styles.dot}>1</span>
        {first}
      </span>
      <span className={styles.stop}>
        <span className={styles.dot}>2</span>
        {second}
      </span>
      <span className={`${styles.stop} ${styles.apart}`}>
        <span className={`${styles.dot} ${styles.square}`} />
        {apart}
      </span>
    </div>
  )
}

export function Start(): ReactElement {
  const navigate = useNavigate()
  const { session } = useSession()
  const enterDraft = useEntryDraft()
  const entries = visibleEntries(startEntries, screens)
  const doors = entries.filter((entry) => DOORS.includes(entry.id))
  const quiet = entries.filter((entry) => !DOORS.includes(entry.id))
  const open = (entry: StartEntry): void =>
    navigate(targetOf(entry, session, screens, enterDraft.read() !== null), entry.subject)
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
                  onClick={() => open(entry)}
                >
                  {entry.label}
                </button>
              </h2>
              <p id={`start-${entry.id}-note`} className={styles.doorNote}>
                {entry.description}
              </p>
              {entry.id === 'money' ? <MoneyArt /> : <FoodArt />}
              <span className={styles.go} aria-hidden="true">
                {DOOR_FOOT[entry.id]} &rarr;
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {quiet.length > 0 ? (
        <ul className={styles.quiet}>
          {quiet.map((entry) => (
            <li key={entry.id} className={styles.quietItem}>
              <button
                type="button"
                className={styles.quietButton}
                aria-describedby={`start-${entry.id}-note`}
                onClick={() => open(entry)}
              >
                {entry.label}
              </button>
              <span id={`start-${entry.id}-note`} className={styles.quietNote}>
                {entry.description}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {toForecastInput(session) === null ? null : (
        <button type="button" className={controls.plain} onClick={() => navigate('picture')}>
          Back to my money picture
        </button>
      )}
    </>
  )
}
