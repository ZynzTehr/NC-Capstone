// src/ui/wren/wren-panel.tsx
// The panel: a non-modal dialog with the heading, the notice, the log, the suggested questions and the question box. It draws
// what the holder holds and tells its owner what the person pressed. What was typed is the box's own state and the log's
// text; nothing leaves this component but through the owner's handlers.
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react'
import type { ContentDate } from '../../packages/content/index'
import { answerLinesFor, chipsOf, entryById, suggestedFor, termsOf } from './answers'
import { MAX_QUESTION } from './match'
import type { WrenScreen } from './targets'
import type { Turn, WrenState } from './wren-holder'
import { WrenAvatar, type Pose } from './wren-avatar'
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
import type { ScreenId } from '../shell/screen-ids'

export const PANEL_HEADING_ID = 'wren-heading'
export const BOX_ID = 'wren-question'

export type PanelProps = {
  screen: WrenScreen
  title: string
  today: ContentDate
  creditReady: boolean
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
  today: ContentDate
  titleOf: PanelProps['titleOf']
  onChip: PanelProps['onChip']
  onShow: PanelProps['onShow']
  onTake: PanelProps['onTake']
}): ReactElement | null {
  const { turn, today, titleOf, onChip, onShow, onTake } = props
  const { reply } = turn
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
      {point?.kind === 'closed' ? <p className={styles.cannot}>{cannotOpen}</p> : null}
    </div>
  )
}

/** The suggested questions under the log: this screen's four at first and after no answer (plus "Words on this screen"
 *  when the screen has hard words), then the first three not yet asked with "More questions", which lists every question of
 *  the screen. */
function Chips(props: {
  screen: WrenScreen
  creditReady: boolean
  state: WrenState
  onChip: (entryId: string) => void
  onWord: (entryId: string) => void
}): ReactElement {
  const { screen, creditReady, state, onChip, onWord } = props
  const [more, setMore] = useState(false)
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
    onShow,
    onTake,
  } = props
  const [text, setText] = useState('')
  const shell = useRef<HTMLDialogElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const noticeLine = useRef<HTMLParagraphElement>(null)
  const logBox = useRef<HTMLDivElement>(null)
  // The notice "Written answers, not AI" (W-U3) stays in view under the head when the head and the notice together take no
  // more than a third of the panel, so the panel never reads as a chatbot once the first answer has scrolled it away. On a
  // shorter panel or at a large text size it scrolls with the log, which needs the room. It sits as far down as the head is
  // tall, which changes with the text size, so both are read whenever a size changes.
  const [noticeStays, setNoticeStays] = useState(false)
  useEffect(() => {
    const box = shell.current
    const top = head.current
    const line = noticeLine.current
    if (box === null || top === null || line === null || typeof ResizeObserver === 'undefined') return undefined
    const read = (): void => {
      const headHeight = top.getBoundingClientRect().height
      box.style.setProperty('--wren-head', `${headHeight}px`)
      setNoticeStays(headHeight + line.getBoundingClientRect().height <= box.clientHeight / 3)
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(box)
    observer.observe(top)
    observer.observe(line)
    return () => observer.disconnect()
  }, [])
  // When a question is put or an answer comes, the panel scrolls to the start of the newest turn, just under the head: the
  // question and the first line of its answer are in view, and the chips and the box are below them. Scrolling to the end of
  // the panel would show only the foot. The person's own place is kept while they type.
  const turns = state.log.length
  const looking = asking !== null
  useEffect(() => {
    const box = shell.current
    const newest = logBox.current?.lastElementChild
    if (box === null || head.current === null || !(newest instanceof HTMLElement) || (turns === 0 && !looking)) return
    const gap = 8
    const line = noticeLine.current
    const cover = line !== null && noticeStays ? line : head.current
    box.scrollTop += newest.getBoundingClientRect().top - cover.getBoundingClientRect().bottom - gap
  }, [turns, looking, noticeStays])
  const submit = (): void => {
    const typed = text.trim()
    if (typed === '') return
    setText('')
    onAsk(typed)
  }
  return (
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
        <div className={styles.face}>
          <WrenAvatar pose={pose} />
        </div>
        <div className={styles.title}>
          <h2 id={PANEL_HEADING_ID} ref={headingRef} tabIndex={-1}>
            {panelHeading}
          </h2>
          <p className={styles.where}>{guideLine(title)}</p>
        </div>
        <button type="button" className={styles.close} aria-label={closeName} onClick={onClose}>
          <Cross />
        </button>
      </div>
      <p className={noticeStays ? `${styles.notice} ${styles.noticeStays}` : styles.notice} ref={noticeLine}>
        {notice}
      </p>
      <div className={styles.log} role="log" aria-live="polite" ref={logBox}>
        <div className={styles.bubble}>
          {greeting.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        {state.log.map((turn) => (
          <div key={turn.key} className={styles.turn} data-turn={turn.key}>
            <div className={`${styles.bubble} ${styles.mine}`} aria-live="off">
              <p>{turn.ask}</p>
            </div>
            <Reply turn={turn} today={today} titleOf={titleOf} onChip={onChip} onShow={onShow} onTake={onTake} />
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
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>
        )}
      </div>
      <div className={styles.foot}>
        <Chips
          key={state.log.length}
          screen={screen}
          creditReady={creditReady}
          state={state}
          onChip={onChip}
          onWord={onWord}
        />
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <label htmlFor={BOX_ID} className={styles.label}>
            {askWords.label}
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
            {askWords.button}
          </button>
          <p id="wren-hint" className={styles.hint}>
            {askHint}
          </p>
        </form>
      </div>
    </dialog>
  )
}
