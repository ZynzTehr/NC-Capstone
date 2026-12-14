// src/ui/parts/source-index.tsx
import type { ReactElement } from 'react'
import { linkNotWorking, sourcesHeading, sourcesIntro, type OfficialLink } from '../../packages/content/index'
import styles from './external-link.module.css'

/** The official addresses written out as text, for a link that does not open. */
export function SourceIndex(props: { links: OfficialLink[] }): ReactElement {
  return (
    <section>
      <h2>{sourcesHeading}</h2>
      <p>{sourcesIntro}</p>
      <p className={styles.note}>{linkNotWorking}</p>
      <ul className={styles.sources}>
        {props.links.map((link) => (
          <li key={link.id} className={styles.source}>
            {link.label}
            <span className={styles.address}>{link.url}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
