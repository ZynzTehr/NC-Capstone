// src/ui/parts/external-link.tsx
import { useLayoutEffect, type ReactElement } from 'react'
import { toReturnValues } from '../../packages/domain'
import { linkNotWorking, newTabNote, type OfficialLink } from '../../packages/content/index'
import { useSession } from '../shell/session-store'
import { useNavigate } from '../shell/shell'
import controls from './controls.module.css'
import { nameRepeats } from './name-repeats'
import styles from './external-link.module.css'

const PRINT_FIRST = 'Print or copy my work first'

/** The only place an outside address becomes a link. It takes a link object from the register and nothing else. */
export function ExternalLink(props: {
  link: OfficialLink
  text?: string
  variant: 'primary' | 'plain' | 'ghost'
  /** Set false on dialogs or tabs that do not render a SourceIndex section, so no broken promise appears. */
  hasSourceIndex?: boolean
  /** Set true inside compact dialogs or multi-link cards where a single notice above already reminds the person. */
  compact?: boolean
}): ReactElement {
  const { link, text, variant, hasSourceIndex = true, compact = false } = props
  const navigate = useNavigate()
  const { session } = useSession()
  const hasWork = toReturnValues(session) !== null && !compact
  useLayoutEffect(() => {
    if (!hasWork) return undefined
    nameRepeats(PRINT_FIRST)
    return () => queueMicrotask(() => nameRepeats(PRINT_FIRST))
  })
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
      <a
        className={variant === 'primary' ? controls.primary : variant === 'ghost' ? controls.choice : controls.plain}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
      >
        {`${text ?? link.label} ${newTabNote}`}
      </a>
      {hasSourceIndex ? (
        <p className={styles.note}>{linkNotWorking}</p>
      ) : compact ? null : (
        <p className={styles.note}>Official address: {link.url}</p>
      )}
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
