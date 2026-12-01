// src/ui/parts/external-link.tsx
import type { ReactElement } from 'react'
import { toReturnValues } from '../../packages/domain'
import { linkNotWorking, newTabNote, type OfficialLink } from '../../packages/content/index'
import { useSession } from '../shell/session-store'
import { useNavigate } from '../shell/shell'
import controls from './controls.module.css'
import styles from './external-link.module.css'

/** The only place an outside address becomes a link. It takes a link object from the register and nothing else. */
export function ExternalLink(props: { link: OfficialLink; text?: string; variant: 'primary' | 'plain' }): ReactElement {
  const { link, text, variant } = props
  const navigate = useNavigate()
  const { session } = useSession()
  return (
    <>
      {toReturnValues(session) === null ? null : (
        <>
          <p className={styles.before}>
            Before I open this link: print or copy my work. This page can lose it while I am away.
          </p>
          <button type="button" className={controls.plain} onClick={() => navigate('week-sheet')}>
            Print or copy my work first
          </button>
        </>
      )}
      <a
        className={variant === 'primary' ? controls.primary : controls.plain}
        href={link.url}
        target="_blank"
        rel="noopener noreferrer"
        referrerPolicy="no-referrer"
      >
        {`${text ?? link.label} ${newTabNote}`}
      </a>
      <p className={styles.note}>{linkNotWorking}</p>
    </>
  )
}
