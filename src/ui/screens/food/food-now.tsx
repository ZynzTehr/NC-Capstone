// src/ui/screens/food/food-now.tsx
// The food-before-benefits box, as the mockup draws it (ticket 56, stage D, row F6): from 64em a row with the heading, the
// text and the address written out on the left and the link on the right, wearing the ghost-button look. It stays a link
// with its full words and its "opens in a new tab" note, and "Link not working?" stays under it.
import type { ReactElement } from 'react'
import type { FoodNowView } from '../../../packages/content/index'
import { ExternalLink } from '../../parts/external-link'
import surface from '../../parts/surface.module.css'
import styles from './food-now.module.css'

export function FoodNow(props: { foodNow: FoodNowView }): ReactElement {
  const { foodNow } = props
  return (
    <section className={`${surface.inkCard} ${styles.box}`} data-food-now="">
      <div className={styles.text}>
        <h2>{foodNow.heading}</h2>
        {foodNow.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className={styles.address}>{foodNow.link.url}</p>
      </div>
      <div className={styles.link}>
        <ExternalLink link={foodNow.link} text={foodNow.action} variant="ghost" />
      </div>
    </section>
  )
}
