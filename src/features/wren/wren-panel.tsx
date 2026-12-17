// src/features/wren/wren-panel.tsx
// Lazy-loaded Wren guide panel: screen chips, inline glossary words, instant topic filter,
// deterministic live plan math, and honest handoffs to vetted free human help.
import { useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react'
import type { ContentDate } from '../../content/types'
import type { Session } from '../../domain'
import { GuideIcon } from '../../design/layout/guide-icons'
import { TopScrollbar } from '../../design/layout/top-scrollbar'
import type { ScreenId } from '../../app/screen-ids'
import { answerLinesFor, chipsOf, entryById, resolveActions, suggestedFor, termsOf } from './knowledge'
import { filterTopics, MAX_QUESTION } from './match'
import type { WrenScreen } from '../../design/primitives/targets'
import { WrenAvatar, type Pose } from '../../design/primitives/wren-avatar'
import type { ClarifyChoice, Turn, WrenState } from '../../app/wren-holder'
import styles from './wren.module.css'
import {
  askHint,
  askWords,
  cannotOpen,
  chipHeadings,
  closeName,
  didYouMean,
  greeting,
  guideLine,
  lookingLine,
  noAnswer,
  notice,
  panelHeading,
  refusals,
  showMe,
  takeMeTo,
  wordTag,
} from './wren-words'

export const PANEL_HEADING_ID = 'wren-heading'
export const BOX_ID = 'wren-question'

export type PanelProps = {
  screen: WrenScreen
  title: string
  today: ContentDate
  creditReady: boolean
  inside: boolean
  session: Session
  state: WrenState
  pose: Pose
  /** The question being looked up, shown while Wren looks. */
  asking: string | null
  hidden: boolean
  headingRef: RefObject<HTMLHeadingElement | null>
  titleOf: (to: ScreenId) => string
  onClose: () => void
  onAsk: (text: string) => void
  onChip: (entryId: string) => void
  onWord: (entryId: string) => void
  onClarifyChoice: (choice: ClarifyChoice) => void
  onShow: (turn: Turn) => void
  onTake: (turn: Turn) => void
}

/** The cross that closes the panel. The button's name says it; the drawing is for the eye. */
function Cross(): ReactElement {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M4 4 L16 16 M16 4 L4 16" />
    </svg>
  )
}

function Reply(props: {
  turn: Turn
  screen: WrenScreen
  inside: boolean
  session: Session
  today: ContentDate
  titleOf: PanelProps['titleOf']
  onChip: PanelProps['onChip']
  onClarifyChoice: PanelProps['onClarifyChoice']
  onShow: PanelProps['onShow']
  onTake: PanelProps['onTake']
}): ReactElement | null {
  const { turn, screen, inside, session, today, titleOf, onChip, onClarifyChoice, onShow, onTake } = props
  const { reply } = turn
  if (reply.kind === 'local') {
    return (
      <div className={styles.localReply}>
        {reply.heading === undefined ? null : <h3 className={styles.localHeading}>{reply.heading}</h3>}
        {reply.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {reply.choices === undefined || reply.choices.length === 0 ? null : (
          <div className={styles.clarifyChoices}>
            {reply.choices.map((choice) => (
              <button
                key={choice.label}
                type="button"
                className={styles.clarifyBtn}
                onClick={() => onClarifyChoice(choice)}
              >
                <span>{choice.label}</span>
                <GuideIcon name="next" size={18} />
              </button>
            ))}
          </div>
        )}
      </div>
    )
  }
  if (reply.kind === 'clarify') {
    const primaryChoices = reply.choices.filter((choice) => choice.action.kind !== 'askAgain')
    const otherChoices = reply.choices.filter((choice) => choice.action.kind === 'askAgain')
    return (
      <div className={styles.clarifyCard}>
        <p className={styles.clarifyPrompt}>{reply.prompt}</p>
        {reply.note === '' ? null : <p className={styles.clarifyNote}>{reply.note}</p>}
        <div className={styles.clarifyChoices}>
          {primaryChoices.map((choice) => (
            <button
              key={choice.label}
              type="button"
              className={styles.clarifyBtn}
              onClick={() => onClarifyChoice(choice)}
            >
              <span>{choice.label}</span>
              <GuideIcon name="next" size={18} />
            </button>
          ))}
        </div>
        {otherChoices.map((choice) => (
          <button
            key={choice.label}
            type="button"
            className={styles.clarifyOther}
            onClick={() => onClarifyChoice(choice)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    )
  }
  if (reply.kind === 'refusal') {
    const point = reply.point ?? null
    return (
      <div className={styles.bubble}>
        {refusals[reply.id].map((line) => (
          <p key={line}>{line}</p>
        ))}
        {point?.kind === 'here' || point?.kind === 'hop' ? (
          <div className={styles.actions}>
            {point.kind === 'here' ? (
              <button
                type="button"
                data-show={turn.key}
                className={`${styles.small} ${styles.solid}`}
                onClick={() => onShow(turn)}
              >
                {showMe}
              </button>
            ) : (
              <button
                type="button"
                data-show={turn.key}
                className={`${styles.small} ${styles.solid}`}
                onClick={() => onTake(turn)}
              >
                {takeMeTo(titleOf(point.to))}
              </button>
            )}
          </div>
        ) : null}
      </div>
    )
  }
  if (reply.kind === 'none') {
    return (
      <div className={styles.bubble}>
        {noAnswer.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    )
  }
  const entry = entryById(reply.id)
  if (entry === undefined) return null
  const lines = answerLinesFor(entry, today)
  const alt = reply.alt === null ? undefined : entryById(reply.alt)
  const point = reply.point
  const quickActions = inside || point !== null ? [] : resolveActions(entry, screen, session)
  return (
    <div className={styles.bubble}>
      {turn.word ? <span className={styles.tag}>{wordTag}</span> : null}
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {point === null && alt === undefined ? null : (
        <div className={styles.actions}>
          {point?.kind === 'here' ? (
            <button
              type="button"
              data-show={turn.key}
              className={`${styles.small} ${styles.solid}`}
              onClick={() => onShow(turn)}
            >
              {showMe}
            </button>
          ) : null}
          {point?.kind === 'hop' ? (
            <button
              type="button"
              data-show={turn.key}
              className={`${styles.small} ${styles.solid}`}
              onClick={() => onTake(turn)}
            >
              {takeMeTo(titleOf(point.to))}
            </button>
          ) : null}
          {alt === undefined ? null : (
            <button type="button" className={styles.small} onClick={() => onChip(alt.id)}>
              {didYouMean(alt.chip)}
            </button>
          )}
        </div>
      )}
      {quickActions.length === 0 ? null : (
        <div className={styles.clarifyChoices}>
          {quickActions.map((choice) => (
            <button
              key={choice.label}
              type="button"
              className={styles.clarifyBtn}
              onClick={() => onClarifyChoice(choice)}
            >
              <span>{choice.label}</span>
              <GuideIcon name="next" size={18} />
            </button>
          ))}
        </div>
      )}
      {point?.kind === 'closed' ? <p className={styles.cannot}>{cannotOpen}</p> : null}
    </div>
  )
}

/** Screen chips + glossary words, smoothly replaced by instant matching topics when the user types 2+ characters. */
function Chips(props: {
  screen: WrenScreen
  creditReady: boolean
  state: WrenState
  query: string
  onPickFiltered: (entryId: string) => void
  onChip: (entryId: string) => void
  onWord: (entryId: string) => void
}): ReactElement {
  const { screen, creditReady, state, query, onPickFiltered, onChip, onWord } = props
  const [more, setMore] = useState(false)
  const filtered = useMemo(() => filterTopics(query, screen, 4), [query, screen])
  if (filtered.length > 0) {
    return (
      <div className={styles.chipBox} data-wren="filter">
        <p className={styles.chipHeading}>{chipHeadings.matching}</p>
        <ul className={styles.chips}>
          {filtered.map((entry) => (
            <li key={entry.id}>
              <button type="button" className={styles.chip} onClick={() => onPickFiltered(entry.id)}>
                {entry.chip}
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }
  const last = state.log.at(-1)
  const asked = new Set(state.log.flatMap((turn) => (turn.reply.kind === 'entry' ? [turn.reply.id] : [])))
  const plain = last === undefined || last.reply.kind === 'none' || last.reply.kind === 'refusal'
  const ids = more
    ? chipsOf(screen)
    : plain
      ? suggestedFor(screen)
      : suggestedFor(screen)
          .filter((id) => !asked.has(id))
          .slice(0, 3)
  const words = plain && !more && (screen !== 'credit-route' || creditReady) ? termsOf(screen) : []
  const heading = more ? chipHeadings.more : plain ? chipHeadings.screen : chipHeadings.also
  return (
    <div className={styles.chipBox}>
      <p className={styles.chipHeading}>{heading}</p>
      <ul className={styles.chips}>
        {ids.map((id) => (
          <li key={id}>
            <button type="button" className={styles.chip} onClick={() => onChip(id)}>
              {entryById(id)?.chip}
            </button>
          </li>
        ))}
        {more || plain ? null : (
          <li>
            <button type="button" className={styles.chip} onClick={() => setMore(true)}>
              {chipHeadings.more}
            </button>
          </li>
        )}
      </ul>
      {words.length === 0 ? null : (
        <>
          <p className={styles.chipHeading}>{chipHeadings.words}</p>
          <ul className={styles.chips}>
            {words.map((id) => (
              <li key={id}>
                <button type="button" className={styles.chip} onClick={() => onWord(id)}>
                  {entryById(id)?.term}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export function WrenPanel(props: PanelProps): ReactElement {
  const {
    screen,
    title,
    today,
    creditReady,
    inside,
    session,
    state,
    pose,
    asking,
    hidden,
    headingRef,
    titleOf,
    onClose,
    onAsk,
    onChip,
    onWord,
    onClarifyChoice,
    onShow,
    onTake,
  } = props
  const [text, setText] = useState('')
  const shell = useRef<HTMLDialogElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const scrollBox = useRef<HTMLDivElement>(null)
  const logBox = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const backdrop = backdropRef.current
    if (hidden || backdrop === null) return undefined
    const onClick = (): void => onClose()
    backdrop.addEventListener('click', onClick)
    return () => backdrop.removeEventListener('click', onClick)
  }, [hidden, onClose])

  const turns = state.log.length
  const looking = asking !== null
  useEffect(() => {
    const box = scrollBox.current
    const newest = logBox.current?.lastElementChild
    if (box === null || !(newest instanceof HTMLElement) || (turns === 0 && !looking)) return
    box.scrollTop = Math.max(
      0,
      newest.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8,
    )
  }, [turns, looking])

  const submit = (): void => {
    const typed = text.trim()
    if (typed === '') return
    setText('')
    onAsk(typed)
  }
  const pickFiltered = (entryId: string): void => {
    setText('')
    onChip(entryId)
  }
  const latestTurn = state.log.at(-1)
  const activeClarify = asking === null && latestTurn?.reply.kind === 'clarify' ? latestTurn : null
  const subtitle = screen === 'picture' ? 'My plan' : guideLine(title)

  return (
    <>
      <div ref={backdropRef} data-wren="backdrop" hidden={hidden} aria-hidden="true" className={styles.backdrop} />
      <dialog
        ref={shell}
        open
        hidden={hidden}
        aria-labelledby={PANEL_HEADING_ID}
        data-wren="panel"
        className={`${styles.panel} screen-only`}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onClose()
          }
        }}
      >
        <div className={styles.head} ref={head}>
          <div className={styles.headArt} aria-hidden="true">
            <div className={`${styles.headBackdrop} surface-green`} />
            <div className={styles.headMoon} />
          </div>
          <div className={styles.headBird}>
            <WrenAvatar key={state.log.length} pose={pose} className={styles.headAvatar} />
          </div>
          <div className={styles.title}>
            <h2 id={PANEL_HEADING_ID} ref={headingRef} tabIndex={-1} className={styles.headTitle}>
              {panelHeading}
            </h2>
            <p className={styles.where}>{subtitle}</p>
          </div>
          <button type="button" className={styles.close} aria-label={closeName} onClick={onClose}>
            <Cross />
          </button>
        </div>

        <TopScrollbar targetRef={scrollBox} variant="wren" active={!hidden} />

        <div className={styles.bodyScroll} ref={scrollBox}>
          {activeClarify !== null ? (
            <div className={styles.log} role="log" aria-live="polite" ref={logBox}>
              <div className={styles.turn} data-turn={activeClarify.key}>
                <Reply
                  turn={activeClarify}
                  screen={screen}
                  inside={inside}
                  session={session}
                  today={today}
                  titleOf={titleOf}
                  onChip={onChip}
                  onClarifyChoice={onClarifyChoice}
                  onShow={onShow}
                  onTake={onTake}
                />
              </div>
            </div>
          ) : (
            <>
              <div className={styles.log} role="log" aria-live="polite" ref={logBox}>
                {state.log.length === 0 ? (
                  <div className={styles.greeting}>
                    {greeting.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                ) : null}
                {state.log.map((turn) => (
                  <div key={turn.key} className={styles.turn} data-turn={turn.key}>
                    <div className={`${styles.bubble} ${styles.mine}`} aria-live="off">
                      <p>{turn.ask}</p>
                    </div>
                    <Reply
                      turn={turn}
                      screen={screen}
                      inside={inside}
                      session={session}
                      today={today}
                      titleOf={titleOf}
                      onChip={onChip}
                      onClarifyChoice={onClarifyChoice}
                      onShow={onShow}
                      onTake={onTake}
                    />
                  </div>
                ))}
                {asking === null ? null : (
                  <div className={styles.turn}>
                    <div className={`${styles.bubble} ${styles.mine}`} aria-live="off">
                      <p>{asking}</p>
                    </div>
                    <div className={styles.thinking}>
                      <span className={styles.sr}>{lookingLine}</span>
                      <span className={styles.dots} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div className={styles.chipsWrap}>
                <Chips
                  key={state.log.length}
                  screen={screen}
                  creditReady={creditReady}
                  state={state}
                  query={text}
                  onPickFiltered={pickFiltered}
                  onChip={onChip}
                  onWord={onWord}
                />
              </div>
            </>
          )}
        </div>

        <div className={styles.foot}>
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault()
              submit()
            }}
          >
            <label htmlFor={BOX_ID} className={styles.label}>
              {activeClarify !== null ? 'Or type your answer' : askWords.label}
            </label>
            <input
              id={BOX_ID}
              type="text"
              className={styles.box}
              value={text}
              maxLength={MAX_QUESTION}
              placeholder={askWords.placeholder}
              autoComplete="off"
              spellCheck={false}
              aria-describedby="wren-hint"
              onChange={(event) => setText(event.target.value)}
            />
            <button type="submit" className={`${styles.small} ${styles.solid}`}>
              <span>{askWords.button}</span>
              <GuideIcon name="next" size={16} />
            </button>
            <p className={styles.notice}>{notice}</p>
            <p id="wren-hint" className={styles.hint}>
              {askHint}
            </p>
          </form>
        </div>
      </dialog>
    </>
  )
}
