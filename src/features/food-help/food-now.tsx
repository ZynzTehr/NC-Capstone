// src/features/food-help/food-now.tsx
import type { ReactElement } from 'react'
import type { FoodNowView } from '../../content/index'
import { ExternalLink } from '../../design/primitives/external-link'
import styles from './california-food.module.css'

export function FoodNow(props: { foodNow: FoodNowView }): ReactElement {
  const { foodNow } = props
  return (
    <section className={styles.foodNowBox} data-food-now="">
      <div className={styles.foodNowText}>
        <h2>{foodNow.heading}</h2>
        {foodNow.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className={styles.address}>{foodNow.link.url}</p>
      </div>
      <div className={styles.foodNowLink}>
        <ExternalLink link={foodNow.link} text={foodNow.action} variant="ghost" />
      </div>
    </section>
  )
}
