// src/ui/screens/food/food.tsx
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
} from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { ExternalLink } from '../../parts/external-link'
import { SourceIndex } from '../../parts/source-index'
import surface from '../../parts/surface.module.css'
import { useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { recordWords } from '../record/record-words'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { CaliforniaFood } from './california-food'
import styles from './food.module.css'

/** Blocks 1 to 4 of the screen: the heading, the place, the checked line and the warning or notice. */
function Top(props: { result: RouteView }): ReactElement {
  const { head } = props.result
  const full = 'channels' in props.result
  return (
    <>
      <ScreenHeading>Start food assistance</ScreenHeading>
      <p className={styles.place}>{head.program === null ? head.place : `${head.place} · ${head.program}`}</p>
      <p className={styles.tier}>{head.tierHeading}</p>
      <p>{head.checkedLine}</p>
      {full ? <p>{noMoneyLine}</p> : null}
      {'warning' in props.result && props.result.warning !== null ? (
        <p className={styles.warning}>{props.result.warning}</p>
      ) : null}
      {'notice' in props.result ? <p className={styles.warning}>{props.result.notice}</p> : null}
    </>
  )
}

/** Blocks 5 to 12 of the screen, for a view that has steps. */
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
        <section>
          <h2>{maintained ? applyOnlineHeading : entryOnlyHeading}</h2>
          {first.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          <ExternalLink link={first.link} text={first.action} variant="primary" />
        </section>
      )}
      {others.length > 0 ? (
        <section>
          <h2>{otherWaysHeading}</h2>
          <ul className={styles.others}>
            {others.map((channel) => (
              <li key={channel.id} className={styles.other}>
                <p className={styles.label}>{channel.label}</p>
                {channel.lines.map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <ExternalLink link={channel.link} text={channel.action} variant="plain" />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {block === null ? null : (
        <section>
          <h2>{block.heading}</h2>
          {block.lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {block.links.map((link) => (
            <ExternalLink key={link.id} link={link} variant="plain" />
          ))}
        </section>
      )}
      {trip.length > 0 ? (
        <section>
          <h2>{beforeTripHeading}</h2>
          <ul>
            {trip.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className={`${surface.inkCard} ${styles.foodNow}`} data-food-now="">
        <h2>{result.foodNow.heading}</h2>
        {result.foodNow.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <ExternalLink link={result.foodNow.link} text={result.foodNow.action} variant="plain" />
      </section>
      <p>{agencyLine}</p>
    </>
  )
}

export function Food(): ReactElement {
  const navigate = useNavigate()
  const place = useMemory().subject.place
  if (place === 'california') return <CaliforniaFood />
  const result = place === null ? null : route(place, todayLocal())
  return (
    <>
      {result === null ? <ScreenHeading>Start food assistance</ScreenHeading> : <Top result={result} />}
      {result !== null && 'channels' in result ? <Steps result={result} /> : null}
      {result === null || place === null ? null : (
        <>
          <button
            type="button"
            className={`${controls.plain} ${styles.stacked}`}
            onClick={() => navigate('sheet', { sheet: { kind: 'routeCard', ref: place } })}
          >
            {printRouteCard}
          </button>
          {'foodNow' in result ? (
            <button
              type="button"
              className={`${controls.plain} ${styles.stacked}`}
              onClick={() => navigate('sheet', { sheet: { kind: 'foodNowChecklist', ref: place } })}
            >
              {printFoodChecklist}
            </button>
          ) : null}
          <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('record')}>
            {recordWords.title}
          </button>
        </>
      )}
      {result === null ? null : <SourceIndex links={result.sourceIndex} />}
      <button type="button" className={controls.plain} onClick={() => navigate('routes')}>
        {chooseAnotherPlace}
      </button>
    </>
  )
}
