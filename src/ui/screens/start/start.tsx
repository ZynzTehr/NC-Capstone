// src/ui/screens/start/start.tsx
import type { ReactElement } from 'react'
import { toForecastInput } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import surface from '../../parts/surface.module.css'
import { useEntryDraft } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { screens } from '../../shell/screens'
import { useSession } from '../../shell/session-store'
import { useNavigate } from '../../shell/shell'
import styles from './start.module.css'
import { startEntries, targetOf, visibleEntries, type StartEntry } from './start-entries'

/** The two entries drawn as doors. Every other entry is a quiet line under them, in list order. */
const DOORS = ['money', 'food']

/** A door's picture, for the eye alone: shapes with no words and no figures. Work on my money shows a small grey
 *  calendar of three weeks with its last days hatched; Start food assistance shows a route of two steps and a third set
 *  apart. */
function DoorArt(props: { id: string }): ReactElement {
  if (props.id === 'money') {
    // Two days before the plan, fourteen plan days of which the last four are hatched, then five days after it.
    const days = Array.from({ length: 21 }, (_, index) =>
      index < 2 || index > 15 ? styles.outside : index > 11 ? styles.short : styles.day,
    )
    return (
      <div className={`${styles.art} ${styles.calendar}`} aria-hidden="true">
        {days.map((kind, index) => (
          <span key={index} className={kind} />
        ))}
      </div>
    )
  }
  return (
    <div className={`${styles.art} ${styles.route}`} aria-hidden="true">
      <span className={styles.stop}>
        <span className={styles.dot} />
        <span className={styles.bar} />
      </span>
      <span className={styles.stop}>
        <span className={styles.dot} />
        <span className={styles.bar} />
      </span>
      <span className={`${styles.stop} ${styles.apart}`}>
        <span className={`${styles.dot} ${styles.square}`} />
        <span className={styles.bar} />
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
              <DoorArt id={entry.id} />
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
              <p id={`start-${entry.id}-note`} className={styles.quietNote}>
                {entry.description}
              </p>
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
