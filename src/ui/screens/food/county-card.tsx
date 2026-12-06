// src/ui/screens/food/county-card.tsx
import { useId, useState, type ReactElement, type ReactNode } from 'react'
import {
  anotherCountyButton,
  applyOnlineHeading,
  cardHeading,
  countyDecidesLine,
  countyViewLines,
  openingNotApplyingLine,
  otherWaysHeading,
  proofHeading,
  proofSummary,
  type CountyView,
  type RouteView,
} from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { ExternalLink } from '../../parts/external-link'
import surface from '../../parts/surface.module.css'
import styles from './california-food.module.css'

type CountyShown = Extract<CountyView, { rows: unknown }>

const lines = (list: string[]): ReactElement[] => list.map((line, index) => <p key={`${index}-${line}`}>{line}</p>)

/** The statewide record is stale or withdrawn: its warning or notice, under its own heading, in place of its steps. */
export function StateNotice(props: { state: RouteView; level: 2 | 3 }): ReactElement | null {
  const { state, level } = props
  const text = 'warning' in state && state.warning !== null ? state.warning : 'notice' in state ? state.notice : null
  if (text === null) return null
  const place = state.head.program === null ? state.head.place : `${state.head.place} · ${state.head.program}`
  return (
    <section>
      {level === 2 ? <h2>{place}</h2> : <h3 className={styles.part}>{place}</h3>}
      <p className={styles.warning}>{text}</p>
    </section>
  )
}

/** A fold the person opens. A button with aria-expanded controls a region that is hidden while it is closed. */
function ProofFold(props: { county: CountyShown }): ReactElement {
  const { proof } = props.county
  const [open, setOpen] = useState(false)
  const regionId = useId()
  return (
    <section>
      <h3 className={styles.part}>{proofHeading}</h3>
      <button
        type="button"
        className={`${controls.plain} ${styles.stacked}`}
        aria-expanded={open}
        aria-controls={regionId}
        onClick={() => setOpen(!open)}
      >
        {proofSummary}
      </button>
      <div id={regionId} hidden={!open}>
        {'line' in proof ? (
          <p>{proof.line}</p>
        ) : (
          <>
            {lines(proof.lines)}
            {proof.caution === null ? null : <p className={styles.caution}>{proof.caution}</p>}
            {proof.links.map((link) => (
              <ExternalLink key={link.id} link={link} variant="plain" />
            ))}
          </>
        )}
      </div>
    </section>
  )
}

function Way(props: { label: string; children: ReactNode }): ReactElement {
  return (
    <li className={styles.other}>
      <p className={styles.label}>{props.label}</p>
      {props.children}
    </li>
  )
}

function channelOf(state: RouteView, id: string) {
  return 'channels' in state ? (state.channels.find((channel) => channel.id === id) ?? null) : null
}

/** Items 1 to 4: the online way, the paper and other ways, the proof fold and the read note. */
function Ways(props: { county: CountyShown; state: RouteView }): ReactElement {
  const { county, state } = props
  const online = channelOf(state, 'online')
  const form = channelOf(state, 'paper-form')
  const line = channelOf(state, 'phone')
  return (
    <>
      {online === null ? (
        <StateNotice state={state} level={3} />
      ) : (
        <section>
          <h3 className={styles.part}>{applyOnlineHeading}</h3>
          {lines(online.lines)}
          <ExternalLink link={online.link} text={online.action} variant="primary" />
        </section>
      )}
      <section>
        <h3 className={styles.part}>{otherWaysHeading}</h3>
        <ul className={styles.others}>
          {county.rows.map((row) => (
            <Way key={row.id} label={row.label}>
              {lines(row.lines)}
              {row.caution === null ? null : <p className={styles.caution}>{row.caution}</p>}
              {row.links.map((link) => (
                <ExternalLink key={link.id} link={link} variant="plain" />
              ))}
            </Way>
          ))}
          {form === null ? null : (
            <Way label={countyViewLines.paperForm}>
              {lines(form.lines)}
              <ExternalLink link={form.link} text={form.action} variant="plain" />
            </Way>
          )}
          {line === null ? null : <Way label={countyViewLines.stateLine}>{lines(line.lines)}</Way>}
        </ul>
        {county.noDetailsLine === null ? null : <p>{county.noDetailsLine}</p>}
        <p>{county.more.text}</p>
        <ExternalLink link={county.more.link} variant="plain" />
      </section>
      <ProofFold county={county} />
      {county.readNote === null ? null : <p>{county.readNote}</p>}
    </>
  )
}

/** The county's card, from the county view joined with the statewide view. `chip` is the line that says how it came. */
export function CountyCard(props: {
  name: string
  county: CountyView
  state: RouteView
  chip: string | null
  onAnother: () => void
}): ReactElement {
  const { name, county, state, chip, onAnother } = props
  const shown = 'rows' in county ? county : null
  return (
    <section className={`${surface.raised} ${styles.card}`} data-route-card="">
      <div className={styles.cardHead} data-card-head="">
        <h2 tabIndex={-1} className={styles.cardHeading}>
          {cardHeading.replaceAll('{name}', name)}
        </h2>
        {shown === null ? null : <p className={styles.agency}>{shown.agency}</p>}
        {chip === null ? null : <p className={styles.chip}>{chip}</p>}
      </div>
      <div className={styles.cardBody}>
        {'warning' in county && county.warning !== null ? <p className={styles.warning}>{county.warning}</p> : null}
        {'notice' in county ? <p className={styles.warning}>{county.notice}</p> : null}
        {shown === null ? <StateNotice state={state} level={3} /> : <Ways county={shown} state={state} />}
      </div>
      <div className={styles.cardFoot} data-card-foot="">
        <p className={styles.checked}>{county.head.checkedLine}</p>
        <p>{openingNotApplyingLine}</p>
        <p>{countyDecidesLine}</p>
        <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={onAnother}>
          {anotherCountyButton}
        </button>
      </div>
    </section>
  )
}
