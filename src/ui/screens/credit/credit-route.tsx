// src/ui/screens/credit/credit-route.tsx
// One credit route, step by step (ticket 57: C1 to C16, the five routes, E1 to E5). The route is named by the subject, and
// the step is React state: Next, Back and the step list never push a history entry, and a reload loses both. The screen has
// no field and keeps nothing. Every outside address is a link of the route's record, drawn by ExternalLink.
import { useId, useState, type ReactElement } from 'react'
import {
  creditRoute,
  creditRouteWords,
  type CreditBoxView,
  type CreditGo,
  type CreditRouteView,
  type CreditStepView,
  type OfficialLink,
} from '../../../packages/content/index'
import controls from '../../parts/controls.module.css'
import { Tag } from '../../parts/eyebrow'
import { ExternalLink } from '../../parts/external-link'
import { SourceIndex } from '../../parts/source-index'
import { useMemory } from '../../shell/memory'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { todayLocal } from '../../shell/today'
import { clampStep, doneLine, footerFor, nextPosition, previousPosition, stepLabel } from './credit-steps'
import styles from './credit.module.css'
import { Glossary } from './glossary'
import { Icon, ROUTE_ICON } from './icons'
import { Reader } from './reader'

type Ready = Extract<CreditRouteView, { view: 'ready' }>

/** A step's heading takes focus as it appears. Each step's heading is a new element (it is keyed by the position), so focus goes
 *  to it on every step change and when the route opens. */
function focusHeading(node: HTMLHeadingElement | null): void {
  node?.focus()
}

/** The sideways prompt and its buttons. Each opens the route and the step it names, with focus on that step's heading. */
function Sideways(props: { prompt: string | null; go: CreditGo[]; open: (go: CreditGo) => void }): ReactElement | null {
  if (props.go.length === 0) return null
  return (
    <div className={styles.sideways}>
      {props.prompt === null ? null : <p className={styles.prompt}>{props.prompt}</p>}
      <div className={styles.buttons}>
        {props.go.map((go) => (
          <button
            key={`${go.route}-${go.step}`}
            type="button"
            className={controls.choice}
            onClick={() => props.open(go)}
          >
            {go.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** The "Official route" box of a step, and under it the route's official addresses written out, so that "Link not working?"
 *  points to a list on the same screen. */
function OfficialBox(props: { box: CreditBoxView; sources: OfficialLink[] }): ReactElement {
  const { box } = props
  return (
    <>
      <div className={styles.box}>
        <p className={styles.boxLabel}>{creditRouteWords.officialLabel}</p>
        <p className={styles.agency}>{box.agency}</p>
        <p className={styles.what}>{box.what}</p>
        <ExternalLink link={box.link} text={box.linkText} variant="primary" />
        <p className={styles.keep}>{creditRouteWords.openNote}</p>
      </div>
      <SourceIndex links={props.sources} />
    </>
  )
}

/** The body of a step. A lead line, then the caution, the list, the other lines, the official box, the fold and the
 *  sideways buttons. A reader step and a words step add the sample report or the six words after their lead. */
function StepBody(props: {
  step: CreditStepView
  sources: OfficialLink[]
  open: (go: CreditGo) => void
}): ReactElement {
  const { step } = props
  const [lead, ...rest] = step.lines
  return (
    <>
      {lead === undefined ? null : <p className={styles.lead}>{lead}</p>}
      {step.kind === 'text' ? (
        <>
          {step.caution === null ? null : <p className={styles.caution}>{step.caution}</p>}
          {step.list === null ? null : (
            <ul className={styles.points}>
              {step.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {rest.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {step.box === null ? null : <OfficialBox box={step.box} sources={props.sources} />}
          {step.fold === null ? null : (
            <details className={styles.fold}>
              <summary>{step.fold.summary}</summary>
              <p>{step.fold.text}</p>
            </details>
          )}
        </>
      ) : (
        <>
          {rest.map((line) => (
            <p key={line}>{line}</p>
          ))}
          {step.kind === 'reader' ? <Reader view={step.reader} /> : <Glossary view={step.reader} />}
        </>
      )}
      <Sideways prompt={step.prompt} go={step.sideways} open={props.open} />
    </>
  )
}

/** The route in view, ready: the card with its step, and "Your route" beside it. The step is state, so a sideways button that
 *  opens another step of this route remounts the screen (the shell's serial) and starts at the step it names. */
function ReadyRoute(props: { view: Ready; entryStep: number }): ReactElement {
  const { view, entryStep } = props
  const navigate = useNavigate()
  const total = view.steps.length
  const [position, setPosition] = useState(() => clampStep(entryStep, total))
  const listId = useId()
  const done = position > total
  const step = view.steps[position - 1]
  const icon = ROUTE_ICON[view.head.id] ?? 'report'

  const open = (go: CreditGo): void => navigate('credit-route', { credit: { route: go.route, step: go.step } })
  const footer = footerFor(
    position,
    total,
    view.steps.map((entry) => entry.heading),
  )
  const stepHeadingId = `${listId}-step`
  return (
    <>
      <div className={styles.layout}>
        <div className={styles.main}>
          <article className={styles.card} aria-labelledby={stepHeadingId}>
            <header className={styles.cardHead}>
              <Icon name={icon} className={styles.routeIcon} />
              <div>
                {done ? null : <p className={styles.stepLine}>{stepLabel(position, total)}</p>}
                <ScreenHeading className={styles.routeTitle}>{view.head.title}</ScreenHeading>
                {view.head.tag === null ? null : (
                  <span className={styles.routeTag} aria-hidden="true">
                    <Tag>{view.head.tag}</Tag>
                  </span>
                )}
                <p className={styles.checked}>{view.head.checkedLine}</p>
              </div>
            </header>
            <div className={styles.bar} aria-hidden="true">
              {view.steps.map((entry, index) => (
                <span key={entry.heading} className={index < position ? styles.segmentOn : styles.segment} />
              ))}
            </div>
            {done || step === undefined ? (
              <div key={position} className={styles.step}>
                <h2 id={stepHeadingId} ref={focusHeading} tabIndex={-1} className={styles.stepHeading}>
                  {creditRouteWords.doneHeading}
                </h2>
                <p className={styles.lead}>{doneLine(view.doneWhat)}</p>
                <h2 className={styles.subHeading}>{creditRouteWords.stepsAgainHeading}</h2>
                <ol className={styles.recap}>
                  {view.steps.map((entry) => (
                    <li key={entry.heading}>{entry.heading}</li>
                  ))}
                </ol>
                <h2 className={styles.subHeading}>{creditRouteWords.keepHeading}</h2>
                <div className={styles.buttons}>
                  <button
                    type="button"
                    className={controls.choice}
                    onClick={() => navigate('sheet', { sheet: { kind: 'creditRoute', ref: view.head.id } })}
                  >
                    {creditRouteWords.printButton}
                  </button>
                </div>
                {view.related.length === 0 ? null : (
                  <>
                    <h2 className={styles.subHeading}>{creditRouteWords.relatedHeading}</h2>
                    <div className={styles.buttons}>
                      {view.related.map((go) => (
                        <button key={go.route} type="button" className={controls.choice} onClick={() => open(go)}>
                          {go.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                <SourceIndex links={view.sourceIndex} />
              </div>
            ) : (
              <div key={position} className={styles.step}>
                <h2 id={stepHeadingId} ref={focusHeading} tabIndex={-1} className={styles.stepHeading}>
                  {step.heading}
                </h2>
                <StepBody step={step} sources={view.sourceIndex} open={open} />
              </div>
            )}
            <div className={styles.footer}>
              <button
                type="button"
                className={styles.back}
                onClick={() => (footer.back.leaves ? navigate('credit') : setPosition(previousPosition(position)))}
              >
                <span aria-hidden="true">&larr; </span>
                {footer.back.label}
              </button>
              {footer.next === null ? null : (
                <button
                  type="button"
                  className={`${controls.primary} ${styles.next}`}
                  onClick={() => setPosition(nextPosition(position, total))}
                >
                  {footer.next.label}
                  <span aria-hidden="true"> &rarr;</span>
                </button>
              )}
            </div>
          </article>
        </div>
        <aside className={styles.side} aria-labelledby={`${listId}-side`}>
          <h2 id={`${listId}-side`} className={styles.asideHeading}>
            {creditRouteWords.listHeading}
          </h2>
          <ol className={styles.stops}>
            {view.steps.map((entry, index) => (
              <li key={entry.heading}>
                <button
                  type="button"
                  className={styles.stop}
                  aria-current={index + 1 === position ? 'step' : undefined}
                  onClick={() => setPosition(index + 1)}
                >
                  <span className={styles.stopNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  {entry.heading}
                </button>
              </li>
            ))}
          </ol>
          <p className={styles.sideNote}>{creditRouteWords.listNote}</p>
          <button type="button" className={controls.plain} onClick={() => navigate('credit')}>
            {creditRouteWords.pickDifferent}
          </button>
        </aside>
      </div>
    </>
  )
}

/** A route that is stale or withdrawn: its heading, its checked line, the warning or the notice and the official sources in
 *  place of its steps, and a way back to the question. */
function RouteFallback(props: { view: Exclude<CreditRouteView, { view: 'ready' }> }): ReactElement {
  const { view } = props
  const navigate = useNavigate()
  return (
    <>
      <ScreenHeading>{view.head.title}</ScreenHeading>
      <p className={styles.checked}>{view.head.checkedLine}</p>
      <p className={styles.warning}>{'warning' in view ? view.warning : view.notice}</p>
      <SourceIndex links={view.sourceIndex} />
      <button type="button" className={controls.choice} onClick={() => navigate('credit')}>
        {creditRouteWords.pickDifferent}
      </button>
    </>
  )
}

export function CreditRoute(): ReactElement | null {
  const { subject } = useMemory()
  const { credit } = subject
  const view = credit === null ? null : creditRoute(credit.route, todayLocal())
  if (credit === null || view === null) return null
  if ('steps' in view) return <ReadyRoute view={view} entryStep={credit.step} />
  return <RouteFallback view={view} />
}
