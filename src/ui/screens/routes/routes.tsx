// src/ui/screens/routes/routes.tsx
import type { ReactElement } from 'react'
import { chooserIntro, releaseCardHeading, releaseCardLine, routes } from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import surface from '../../parts/surface.module.css'
import { WorksheetOffer } from '../../parts/worksheet-offer'
import { growing, growInto } from '../../motion/grow-into'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import styles from './routes.module.css'
import { helpAttr } from '../../wren/targets'

export function Routes(): ReactElement {
  const navigate = useNavigate()
  const choices = routes(todayLocal())
  return (
    <>
      <ScreenHeading>Choose my assistance route</ScreenHeading>
      <p>{chooserIntro}</p>
      <ul className={styles.doors} {...helpAttr('routes-places')}>
        {choices.map((choice) => (
          <li key={choice.id} className={`${surface.raised} ${styles.door}`}>
            <h2 className={styles.doorHeading}>
              <button
                type="button"
                className={styles.doorButton}
                onClick={(event) => {
                  // The card grows into the window as the screen changes (ticket 62, stage 3); a press while it runs does nothing.
                  if (growing()) return
                  const card = event.currentTarget.closest('li')
                  if (card !== null) growInto(card)
                  navigate('food', { place: choice.id, county: null })
                }}
              >
                {choice.program === null ? choice.place : `${choice.place} · ${choice.program}`}
              </button>
            </h2>
            <p className={styles.tier}>{choice.tierHeading}</p>
            {choice.lines.map((line) => (
              <p key={line} className={styles.line}>
                {line}
              </p>
            ))}
          </li>
        ))}
      </ul>
      <WorksheetOffer />
      <h2>{releaseCardHeading}</h2>
      <p>{releaseCardLine}</p>
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        Back to start
      </button>
    </>
  )
}
