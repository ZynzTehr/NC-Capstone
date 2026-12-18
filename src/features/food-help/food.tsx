// src/features/food-help/food.tsx
import type { ReactElement } from 'react'
import {
  agencyLine,
  applyOnlineHeading,
  beforeTripHeading,
  chooseAnotherPlace,
  entryOnlyHeading,
  handoffLines,
  noMoneyLine,
  otherWaysHeading,
  printFoodChecklist,
  printRouteCard,
  route,
  type ChannelView,
  type RouteView,
} from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import controls from '../../design/primitives/controls.module.css'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { WorksheetOffer } from './worksheet-offer'
import { useMemory } from '../../app/memory'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { recordWords } from '../../design/primitives/forms/record-words'
import { helpAttr } from '../../design/primitives/targets'
import styles from './food.module.css'
import { FoodNow } from './food-now'

function Top(props: { result: RouteView }): ReactElement {
  const { head } = props.result
  const full = 'channels' in props.result
  return (
    <>
      <p className={spread.kicker}>{head.tierHeading}</p>
      <h2 className={spread.slipHead}>{head.program === null ? head.place : `${head.place} · ${head.program}`}</h2>
      <p className={spread.muted}>{head.checkedLine}</p>
      {full ? <p>{noMoneyLine}</p> : null}
      {'warning' in props.result && props.result.warning !== null ? (
        <p className={spread.warning}>{props.result.warning}</p>
      ) : null}
      {'notice' in props.result ? <p className={spread.warning}>{props.result.notice}</p> : null}
    </>
  )
}

function Steps(props: { result: Extract<RouteView, { channels: ChannelView[] }> }): ReactElement {
  const { result } = props
  const [first, ...others] = result.channels
  const maintained = 'proofReturn' in result
  const block = maintained ? result.proofReturn : null
  const trip = maintained ? result.beforeTrip : []
  return (
    <>
      {result.intro.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {handoffLines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {first === undefined ? null : (
        <section className={spread.goldSlip} {...helpAttr('food-apply')}>
          <h3 className={styles.part}>{maintained ? applyOnlineHeading : entryOnlyHeading}</h3>
          {first.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <ExternalLink link={first.link} text={first.action} variant="primary" />
        </section>
      )}
      {others.length > 0 ? (
        <section className={styles.section}>
          <h3 className={styles.part}>{otherWaysHeading}</h3>
          <ul className={styles.others}>
            {others.map((channel) => (
              <li key={channel.id} className={styles.other}>
                <p className={styles.otherLabel}>{channel.label}</p>
                {channel.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <ExternalLink link={channel.link} text={channel.action} variant="plain" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <WorksheetOffer />
      {block === null ? null : (
        <section className={styles.section}>
          <h3 className={styles.part}>{block.heading}</h3>
          {block.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {block.links.map((link) => (
            <ExternalLink key={link.id} link={link} variant="plain" />
          ))}
        </section>
      )}
      {trip.length > 0 ? (
        <section className={styles.section}>
          <h3 className={styles.part}>{beforeTripHeading}</h3>
          <ul>
            {trip.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <FoodNow foodNow={result.foodNow} />
      <p>{agencyLine}</p>
    </>
  )
}

export function Food(): ReactElement {
  const navigate = useNavigate()
  const place = useMemory().subject.place
  const result = place === null ? null : route(place, todayLocal())
  return (
    <GuideSpread
      scene="market"
      layout="sceneLeft"
      chapter={{ topic: 'food', label: 'Food & financial help', head: 'Start food', accent: 'assistance.' }}
    >
      <div className={spread.subBar}>
        <button type="button" className={spread.backLink} onClick={() => navigate('routes')}>
          <GuideIcon name="prev" size={16} />
          <span>{chooseAnotherPlace}</span>
        </button>
      </div>
      {result === null ? null : <Top result={result} />}
      {result !== null && 'channels' in result ? <Steps result={result} /> : null}
      {result !== null && !('channels' in result) ? <WorksheetOffer /> : null}
      {result === null || place === null ? null : (
        <div className={styles.extras}>
          <button
            type="button"
            className={controls.plain}
            onClick={() => navigate('sheet', { sheet: { kind: 'routeCard', ref: place } })}
          >
            {printRouteCard}
          </button>
          {'foodNow' in result ? (
            <button
              type="button"
              className={controls.plain}
              onClick={() => navigate('sheet', { sheet: { kind: 'foodNowChecklist', ref: place } })}
            >
              {printFoodChecklist}
            </button>
          ) : null}
          <button type="button" className={controls.plain} onClick={() => navigate('record')}>
            {recordWords.title}
          </button>
        </div>
      )}
      {result === null ? null : <SourceIndex links={result.sourceIndex} />}
    </GuideSpread>
  )
}
