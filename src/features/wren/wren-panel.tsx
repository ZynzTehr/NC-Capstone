// src/features/wren/wren-panel.tsx
// Lazy-loaded Wren guide panel: starry header, scrollable log/chips area, and question form.
import { useEffect, useRef, useState, type ReactElement, type RefObject } from 'react'
import type { ScreenId } from '../../app/screen-ids'
import type { ClarifyChoice, Turn, WrenState } from '../../app/wren-holder'
import type { ContentDate } from '../../content/types'
import { GuideIcon } from '../../design/layout/guide-icons'
import { TopScrollbar } from '../../design/layout/top-scrollbar'
import type { WrenScreen } from '../../design/primitives/targets'
import { WrenAvatar, type Pose } from '../../design/primitives/wren-avatar'
import type { Session } from '../../domain'
import { MAX_QUESTION } from './match'
import { WrenChips, WrenReply } from './wren-message-list'
import msg from './wren-messages.module.css'
import { askHint, askWords, closeName, greeting, guideLine, lookingLine, notice, panelHeading } from './wren-words'
import styles from './wren.module.css'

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

function Cross(): ReactElement {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M4 4 L16 16 M16 4 L4 16" />
    </svg>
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
  const chipsWrap = useRef<HTMLDivElement>(null)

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
  const scrollToChips = (): void => {
    requestAnimationFrame(() => {
      const box = scrollBox.current
      const wrap = chipsWrap.current
      if (box === null || wrap === null) return
      box.scrollTop = Math.max(
        0,
        wrap.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 8,
      )
    })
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
            <WrenAvatar key={latestTurn?.key ?? 0} pose={pose} header className={styles.headAvatar} />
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
            <div className={msg.log} role="log" aria-live="polite" ref={logBox}>
              <div className={msg.turn} data-turn={activeClarify.key}>
                <WrenReply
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
              <div className={msg.log} role="log" aria-live="polite" ref={logBox}>
                {state.log.length === 0 ? (
                  <div className={msg.greeting}>
                    {greeting.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                ) : null}
                {state.log.map((turn) => (
                  <div key={turn.key} className={msg.turn} data-turn={turn.key}>
                    <div className={`${msg.bubble} ${msg.mine}`} aria-live="off">
                      <p>{turn.ask}</p>
                    </div>
                    <WrenReply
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
                  <div className={msg.turn}>
                    <div className={`${msg.bubble} ${msg.mine}`} aria-live="off">
                      <p>{asking}</p>
                    </div>
                    <div className={msg.thinking}>
                      <span className={msg.sr}>{lookingLine}</span>
                      <span className={msg.dots} aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    </div>
                  </div>
                )}
              </div>
              <div className={msg.chipsWrap} ref={chipsWrap}>
                <WrenChips
                  key={latestTurn?.key ?? 0}
                  screen={screen}
                  creditReady={creditReady}
                  state={state}
                  query={text}
                  onMore={scrollToChips}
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
            <button type="submit" className={`${msg.small} ${msg.solid}`}>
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
