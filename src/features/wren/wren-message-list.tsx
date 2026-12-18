// src/features/wren/wren-message-list.tsx
// Reply bubbles, clarification/local calculation cards, and instant topic/glossary chips for WrenPanel.
import { useMemo, useState, type ReactElement } from 'react'
import type { ScreenId } from '../../app/screen-ids'
import type { ClarifyChoice, Turn, WrenState } from '../../app/wren-holder'
import type { ContentDate } from '../../content/types'
import { GuideIcon } from '../../design/layout/guide-icons'
import type { WrenScreen } from '../../design/primitives/targets'
import type { Session } from '../../domain'
import { answerLinesFor, chipsOf, entryById, resolveActions, suggestedFor, termsOf } from './knowledge'
import { filterTopics } from './match'
import styles from './wren-messages.module.css'
import { cannotOpen, chipHeadings, didYouMean, noAnswer, refusals, showMe, takeMeTo, wordTag } from './wren-words'

export function WrenReply(props: {
  turn: Turn
  screen: WrenScreen
  inside: boolean
  session: Session
  today: ContentDate
  titleOf: (to: ScreenId) => string
  onChip: (entryId: string) => void
  onClarifyChoice: (choice: ClarifyChoice) => void
  onShow: (turn: Turn) => void
  onTake: (turn: Turn) => void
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

export function WrenChips(props: {
  screen: WrenScreen
  creditReady: boolean
  state: WrenState
  query: string
  onMore: () => void
  onPickFiltered: (entryId: string) => void
  onChip: (entryId: string) => void
  onWord: (entryId: string) => void
}): ReactElement {
  const { screen, creditReady, state, query, onMore, onPickFiltered, onChip, onWord } = props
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
            <button
              type="button"
              className={styles.chip}
              onClick={() => {
                setMore(true)
                onMore()
              }}
            >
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
