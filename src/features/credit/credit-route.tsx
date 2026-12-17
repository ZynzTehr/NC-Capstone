// src/features/credit/credit-route.tsx
// One reviewed credit & identity route, step by step, inside the third-build sceneLeft GuideSpread.
import { useId, useState, type ReactElement } from 'react'
import {
  creditRoute,
  creditRouteWords,
  type CreditBoxView,
  type CreditGo,
  type CreditRouteView,
  type CreditStepView,
  type OfficialLink,
} from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import { GuideSpread } from '../../design/layout/guide-spread'
import spread from '../../design/layout/guide-spread.module.css'
import controls from '../../design/primitives/controls.module.css'
import { Tag } from '../../design/primitives/eyebrow'
import { ExternalLink } from '../../design/primitives/external-link'
import { SourceIndex } from '../../design/primitives/source-index'
import { useMemory } from '../../app/memory'
import { ScreenHeading } from '../../app/screen-heading'
import { useNavigate } from '../../app/shell'
import { todayLocal } from '../../app/today'
import { clampStep, doneLine, footerFor, nextPosition, previousPosition, stepLabel } from './credit-steps'
import styles from './credit-route.module.css'
import { Glossary } from './glossary'
import { Reader } from './reader'

type Ready = Extract<CreditRouteView, { view: 'ready' }>

function focusHeading(node: HTMLHeadingElement | null): void {
  node?.focus()
}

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

function ReadyRoute(props: { view: Ready; entryStep: number }): ReactElement {
  const { view, entryStep } = props
  const navigate = useNavigate()
  const total = view.steps.length
  const [position, setPosition] = useState(() => clampStep(entryStep, total))
  const listId = useId()
  const done = position > total
  const step = view.steps[position - 1]
  const open = (go: CreditGo): void => navigate('credit-route', { credit: { route: go.route, step: go.step } })
  const footer = footerFor(
    position,
    total,
    view.steps.map((entry) => entry.heading),
  )
  const stepHeadingId = `${listId}-step`

  return (
    <GuideSpread
      scene="lamp"
      layout="sceneLeft"
      showEyebrow={false}
      chapter={{ topic: 'credit', label: 'Money guide', head: 'Credit &', accent: 'identity.', asHeading: false }}
    >
      <div className={spread.subBar}>
        <button type="button" className={spread.backLink} onClick={() => navigate('credit')}>
          <GuideIcon name="prev" size={16} />
          <span>{creditRouteWords.pickDifferent}</span>
        </button>
      </div>

      <article className={styles.card} aria-labelledby={stepHeadingId}>
        <header>
          {done ? null : <p className={styles.stepLine}>{stepLabel(position, total)}</p>}
          <ScreenHeading className={styles.routeTitle}>{view.head.title}</ScreenHeading>
          {view.head.tag === null ? null : <Tag>{view.head.tag}</Tag>}
          <p className={styles.checked}>{view.head.checkedLine}</p>
        </header>
        <div className={styles.bar} aria-hidden="true">
          {view.steps.map((entry, index) => (
            <span key={entry.heading} className={index < position ? styles.segmentOn : styles.segment} />
          ))}
        </div>
        {done || step === undefined ? (
          <div key={position}>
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
          <div key={position}>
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
            <GuideIcon name="prev" size={16} />
            <span>{footer.back.label}</span>
          </button>
          {footer.next === null ? null : (
            <button type="button" className={spread.primary} onClick={() => setPosition(nextPosition(position, total))}>
              {footer.next.label}
              <GuideIcon name="next" size={16} />
            </button>
          )}
        </div>
      </article>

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
      </aside>
    </GuideSpread>
  )
}

function RouteFallback(props: { view: Exclude<CreditRouteView, { view: 'ready' }> }): ReactElement {
  const { view } = props
  const navigate = useNavigate()
  return (
    <GuideSpread
      scene="lamp"
      layout="sceneLeft"
      showEyebrow={false}
      chapter={{ topic: 'credit', label: 'Money guide', head: 'Credit &', accent: 'identity.', asHeading: false }}
    >
      <ScreenHeading className={styles.routeTitle}>{view.head.title}</ScreenHeading>
      <p className={styles.checked}>{view.head.checkedLine}</p>
      <p className={styles.warning}>{'warning' in view ? view.warning : view.notice}</p>
      <SourceIndex links={view.sourceIndex} />
      <button type="button" className={spread.outline} onClick={() => navigate('credit')}>
        {creditRouteWords.pickDifferent}
      </button>
    </GuideSpread>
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
