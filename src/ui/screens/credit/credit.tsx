// src/ui/screens/credit/credit.tsx
// The question screen of the credit section (ticket 57, K1 to K22): one question with up to five plain choices. It has no
// field, stores nothing and reads nothing of the person's.
import { useId, type ReactElement } from 'react'
import { creditChoices, creditQuestionWords } from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { Tag } from '../../parts/eyebrow'
import surface from '../../parts/surface.module.css'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { helpAttr } from '../../wren/targets'
import styles from './credit.module.css'
import { Icon, ROUTE_ICON } from './icons'

const words = creditQuestionWords

export function Credit(): ReactElement {
  const navigate = useNavigate()
  const choices = creditChoices(todayLocal())
  const sideId = useId()
  const open = (route: string): void => navigate('credit-route', { credit: { route, step: 1 } })
  return (
    <>
      <p className={`${styles.eyebrow} screen-only`}>
        <Tag>{words.label}</Tag>
      </p>
      <ScreenHeading>{words.heading}</ScreenHeading>
      <div className={styles.layout}>
        <div className={styles.main}>
          <p className={styles.lead}>{words.lead}</p>
          <h2 className={styles.question} {...helpAttr('credit-questions')}>
            {words.question}
          </h2>
          <ul className={styles.options}>
            {choices.map((choice) => (
              <li key={choice.id} className={`${surface.raised} ${styles.option}`}>
                <Icon name={ROUTE_ICON[choice.id] ?? 'report'} className={styles.optionIcon} />
                <span className={styles.optionText}>
                  <button
                    type="button"
                    className={styles.optionButton}
                    aria-describedby={`${sideId}-${choice.id}`}
                    onClick={() => open(choice.id)}
                  >
                    {choice.label}
                  </button>
                  {choice.tag === null ? null : (
                    <span className={styles.optionTag} aria-hidden="true">
                      <Tag>{choice.tag}</Tag>
                    </span>
                  )}
                  <span id={`${sideId}-${choice.id}`} className={styles.optionLine}>
                    {choice.line}
                  </span>
                </span>
                <span className={styles.arrow} aria-hidden="true">
                  &rarr;
                </span>
              </li>
            ))}
          </ul>
        </div>
        <aside className={styles.aside} aria-labelledby={`${sideId}-how`}>
          <div>
            <h2 id={`${sideId}-how`} className={styles.asideHeading}>
              {words.sideHeading}
            </h2>
            <ul className={styles.notes}>
              {words.sideLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          {choices.some((choice) => choice.id === 'credit-report') ? (
            <div className={styles.notSure}>
              <h2 className={styles.asideHeading}>{words.notSureHeading}</h2>
              <p>{words.notSureLine}</p>
              <button type="button" className={controls.choice} onClick={() => open('credit-report')}>
                {words.notSureButton}
              </button>
            </div>
          ) : null}
        </aside>
      </div>
      <button type="button" className={controls.plain} onClick={() => navigate('start')}>
        Back to start
      </button>
    </>
  )
}
