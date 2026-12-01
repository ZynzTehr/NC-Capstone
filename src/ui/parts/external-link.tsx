// src/ui/parts/external-link.tsx
import type { ReactElement } from 'react'
import { linkNotWorking, newTabNote, type OfficialLink } from '../../packages/content/index'
import controls from './controls.module.css'
import styles from './external-link.module.css'

/** The only place an outside address becomes a link. It takes a link object from the register and nothing else. */
export function ExternalLink(props: { link: OfficialLink; text?: string; variant: 'primary' | 'plain' }): ReactElement {
  const { link, text, variant } = props
  return (
    <>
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
