// src/ui/parts/external-link.tsx
import { useLayoutEffect, type ReactElement } from 'react'
import { toReturnValues } from '../../packages/domain'
import { newTabNote } from '../../packages/content/strings'
import type { OfficialLink } from '../../packages/content/types'
import { useSession } from '../shell/session-store'
import { useNavigate } from '../shell/shell'
import controls from './controls.module.css'
import { nameRepeats } from './name-repeats'
import styles from './external-link.module.css'

const PRINT_FIRST = 'Print or copy my work first'

/** Crisp diagonal up-right arrow matching the third-build guide icon set. Decorative only. */
function OutArrow(): ReactElement {
  return (
    <svg
      className={styles.arrow}
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 19 19 5M6 5h13v13" />
    </svg>
  )
}

/** The only place an outside address becomes a link. It takes a link object from the register and nothing else. */
export function ExternalLink(props: {
  link: OfficialLink
  text?: string
  variant: 'primary' | 'plain' | 'ghost'
  /** Retained for caller compatibility; official addresses live in SourceIndex rather than inline below each link. */
  hasSourceIndex?: boolean
  /** Set true inside compact dialogs or multi-link cards where a single notice above already reminds the person. */
  compact?: boolean
}): ReactElement {
  const { link, text, variant, compact = false } = props
  const navigate = useNavigate()
  const { session } = useSession()
  const hasWork = toReturnValues(session) !== null && !compact
  useLayoutEffect(() => {
    if (!hasWork) return undefined
    nameRepeats(PRINT_FIRST)
    return () => queueMicrotask(() => nameRepeats(PRINT_FIRST))
  })
  const linkClass = variant === 'primary' ? styles.primary : variant === 'ghost' ? styles.ghost : styles.plain
  return (
    <>
      {hasWork ? (
        <>
          <p className={styles.before}>
            Before I open this link: print or copy my work. This page can lose it while I am away.
          </p>
          <button type="button" className={controls.plain} onClick={() => navigate('week-sheet')}>
            {PRINT_FIRST}
          </button>
        </>
      ) : null}
      <a className={linkClass} href={link.url} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
        <span className={styles.label}>{text ?? link.label}</span>
        <span className={styles.srOnly}>{` ${newTabNote}`}</span>
        <OutArrow />
      </a>
    </>
  )
}

export type SiteFilePath = '/third-party-licences.txt'

/** A link to a file of this site's own origin (the licences file, ticket 60), by a closed list of root paths with no query. It is here because this
 *  file is the one place the source scan lets an anchor be written. It opens in a new tab with no opener and no referrer, so the work
 *  in this page stays where it is: leaving in the same tab would lose it. It is not an outside address, so it takes no register
 *  link, no "official site" note and no warning to print first. */
export function SiteFileLink(props: { path: SiteFilePath; text: string }): ReactElement {
  const { path, text } = props
  return (
    <a className={controls.plain} href={path} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
      {text}
    </a>
  )
}
