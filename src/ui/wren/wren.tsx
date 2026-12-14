// src/ui/wren/wren.tsx
// Wren, the helper in the corner (ticket 58). The dock is a button at the bottom right; the panel is a non-modal dialog that
// answers in writing from the entries in this folder; "Show me" dims the page and rings the thing. Wren is scripted: no
// model, no network, and nothing typed leaves this page or enters the address, the history state, the title or storage. The
// frame mounts it once, last in the page, so each screen's own tab order is unchanged and the dock is the last stop.
import {
  Component,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { useGuideChrome } from '../guide/guide-chrome'
import { useMotionLevel } from '../motion/motion-provider'
import { creditReader } from '../../packages/content/index'
import { toForecastInput, toReturnValues } from '../../packages/domain'
import {
  useCardBill,
  useContinueDraft,
  useEntryDraft,
  useGuidedDraft,
  useGuideQuestion,
  useMemory,
  useUpdateDraft,
  useWrenHolder,
} from '../shell/memory'
import { holdsWork } from '../screens/clear/clear-work'
import { canContinue } from '../screens/continue/can-continue'
import { useNavigate, useScreen } from '../shell/shell'
import { todayLocal } from '../shell/today'
import type { ScreenId } from '../shell/screen-ids'
import { screens } from '../shell/screens'
import { entryById, targetFor } from './answers'
import { findTarget } from './dom'
import { answerFor, guardFor } from './match'
import { breatheOnce } from '../motion/moves'
import { replyFor, replyForChip, type Facts } from './reply'
import { Spotlight } from './spotlight'
import { guidedTargetArrives, type TargetId, type WrenScreen } from './targets'
import {
  buildUncertainClarification,
  evaluatePurchaseForWren,
  matchLocalClarification,
  type ClarifyChoice,
} from './wren-clarify'
import { matchGuideKnowledge, matchSpecificGuideTopic } from './wren-guide-knowledge'
import type { Hop, Reply, Turn } from './wren-holder'
import { WrenAvatar, type Pose } from './wren-avatar'
import { WrenPanel } from './wren-panel'
import styles from './wren.module.css'
import { dockWords } from './wren-words'

/** How long Wren looks before it answers, and how long a mood shows after an answer or a spotlight. */
const LOOK_MS = 550
const MOOD_MS = 2500
/** How many frames a hop waits for its target to be drawn on the new screen. */
const ARRIVAL_FRAMES = 8
/** The space kept between a control and the dock when the page is moved to clear it, in pixels. */
const DOCK_GAP = 8

/** Wren draws nothing when it fails: a helper that faulted must not replace the screen or add a second error. */
export class WrenBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  override render(): ReactNode {
    return this.state.failed ? null : this.props.children
  }
}

/** The control that opens the panel where the person is: the dock when it is drawn, else the top bar's button. */
function opener(corner: HTMLButtonElement | null, top: HTMLButtonElement | null): HTMLButtonElement | null {
  return corner !== null && getComputedStyle(corner).display !== 'none' ? corner : top
}

type Mood = 'glad' | 'unsure' | 'pointing' | 'thinking' | null
type Spot = { key: number; target: TargetId; callout: string }

const titleOf = (to: ScreenId): string => screens[to]?.title ?? to

/** The mood an answer shows: pointing when it has a button that points, unsure when Wren has no answer or refuses, glad
 *  otherwise. */
function moodOf(reply: Reply): Mood {
  if (reply.kind === 'refusal' || reply.kind === 'none') return 'unsure'
  if (reply.kind === 'clarify') return 'thinking'
  if (reply.kind === 'local') return 'glad'
  return reply.point?.kind === 'here' || reply.point?.kind === 'hop' ? 'pointing' : 'glad'
}

function calloutOf(reply: Reply): string | null {
  if (reply.kind === 'entry') return entryById(reply.id)?.callout ?? null
  if (reply.kind === 'refusal' && reply.id === 'OO3') return entryById('W67')?.callout ?? null
  return null
}

function arrivalTargetOf(reply: Reply, to: ScreenId): TargetId | null {
  if (reply.kind === 'entry') {
    const entry = entryById(reply.id)
    return entry === undefined ? null : targetFor(entry, to)
  }
  if (reply.kind === 'refusal' && reply.id === 'OO3' && to === 'credit') return 'credit-questions'
  return null
}

/** Wren drawn inside the About dialog (ticket 58, decision 16): its dock, panel, veil, ring and card are the dialog's own, so
 *  they can be pressed while the page behind is inert. It is on the screen `about`, looks for its targets only inside the
 *  dialog, and cannot take the person to another screen from there. */
export type Inside = { dialog: RefObject<HTMLDialogElement | null>; title: string }

export function Wren(props: { inside?: Inside; bar?: HTMLElement | null }): ReactElement {
  const { inside, bar } = props
  const holder = useWrenHolder()
  const state = useSyncExternalStore(holder.subscribe, holder.read)
  const shellScreen = useScreen()
  const screen: WrenScreen = inside === undefined ? shellScreen : 'about'
  const scope: ParentNode = inside?.dialog.current ?? document
  const navigate = useNavigate()
  const chrome = useGuideChrome()
  const memory = useMemory()
  const entryDraft = useEntryDraft()
  const cardBill = useCardBill()
  const guideQuestion = useGuideQuestion()
  const continueDraft = useContinueDraft()
  const updateDraft = useUpdateDraft()
  const guidedDraft = useGuidedDraft()
  const today = todayLocal()
  const readerView = creditReader(today)
  const creditReady = readerView !== null && 'words' in readerView
  const { level } = useMotionLevel()
  const still = level === 'still'
  const [asking, setAsking] = useState<string | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [mood, setMood] = useState<Mood>(null)
  const dock = useRef<HTMLButtonElement>(null)
  // Below 40em the dock is not drawn and Ask Wren is a button in the top bar (ticket 61, stage 3a, D3). The frame gives the place
  // for it, and the button is drawn into that place from here, so it opens the same panel and gives it back its focus.
  const barButton = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  // The "?" button that opened Wren, so closing returns focus to it (ticket 58, decision 14, row HM3).
  const returnFocus = useRef<(() => void) | null>(null)
  // What to focus once the next render has drawn it: the heading when the panel was opened, the dock (or "?" mark) when it
  // was closed, or the "Show me" that was pressed when the spotlight ends.
  const focusNext = useRef<'heading' | 'dock' | number | null>(null)
  // Whether the last input was a key or a press: a close with the pointer gives the focus back without moving the page, so the place
  // Wren pointed at stays in view; a close with the keyboard brings the control into view, where the focus is seen (ticket 61, 3a, D3).
  const byKey = useRef(true)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const frames = useRef<number[]>([])

  const facts: Facts = useMemo(
    () => ({
      present: (id) => findTarget(id, scope) !== null,
      // The page behind About is inert and About stays open, so no screen can open from inside it.
      canShow: (to) => inside === undefined && screens[to]?.canShow(memory) === true,
      // What a hop would find on arriving: the guided start opens on the step the person left (step 1 when nothing is held), Clear
      // draws its button only while work is held, Record draws its choice only once there is a return to choose records for, and Continue
      // draws Scan a code only while it can take work.
      arrives: (id) => {
        if (!guidedTargetArrives(id, guidedDraft.read()?.step ?? 1)) return false
        if (id === 'clear-button') {
          const typing =
            cardBill.holds() ||
            guideQuestion.holds() ||
            continueDraft.holds() ||
            updateDraft.holds() ||
            guidedDraft.holds()
          return holdsWork(memory.session, entryDraft.read(), typing)
        }
        if (id === 'record-choose') return toReturnValues(memory.session) !== null
        // Continue draws its code grid and Scan a code only when the session is empty or is the one Continue stored; otherwise it draws Clear my work first.
        if (id === 'continue-scan' || id === 'continue-code') return canContinue(memory.session, continueDraft.read())
        return true
      },
    }),
    [scope, inside, memory, guidedDraft, cardBill, guideQuestion, continueDraft, updateDraft, entryDraft],
  )
  const title = inside === undefined ? (screens[shellScreen]?.title ?? '') : inside.title

  const later = useCallback((work: () => void, ms: number): void => {
    timers.current.push(setTimeout(work, ms))
  }, [])
  const cancelAll = useCallback((): void => {
    for (const timer of timers.current) clearTimeout(timer)
    for (const frame of frames.current) cancelAnimationFrame(frame)
    timers.current = []
    frames.current = []
  }, [])
  // Closes the panel and leaves focus where it is, as Escape does from anywhere on the page.
  const closeQuiet = useCallback((): void => {
    cancelAll()
    setAsking(null)
    setMood(null)
    returnFocus.current = null
    holder.setOpen(false)
  }, [cancelAll, holder])
  // A pointing mood stays while its button is there; any other shows for a moment and goes back to listening.
  const showMood = useCallback(
    (next: Mood): void => {
      setMood(next)
      if (next !== 'pointing') later(() => setMood(null), MOOD_MS)
    },
    [later],
  )
  const endSpot = useCallback(
    (key: number): void => {
      setSpot(null)
      holder.setOpen(true)
      focusNext.current = key
      showMood('glad')
    },
    [holder, showMood],
  )

  // A hop's answer reaches the new screen: the ring goes up when the thing is drawn, which can take a frame or two, and the panel
  // opens with the answer and no button when it never is.
  const arrive = useCallback(
    (hop: Hop): void => {
      const { reply } = hop.turn
      if (reply.kind !== 'entry' && reply.kind !== 'refusal') return
      const target = arrivalTargetOf(reply, hop.to)
      let tries = 0
      const look = (): void => {
        if (target !== null && findTarget(target, scope) !== null) {
          holder.replace({ ...hop.turn, reply: { ...reply, point: { kind: 'here', target } } })
          setSpot({ key: hop.turn.key, target, callout: calloutOf(reply) ?? '' })
          return
        }
        tries += 1
        if (target !== null && tries < ARRIVAL_FRAMES) {
          frames.current.push(requestAnimationFrame(look))
          return
        }
        holder.replace({ ...hop.turn, reply: { ...reply, point: null } })
        focusNext.current = 'heading'
        holder.setOpen(true)
      }
      look()
    },
    [holder, scope],
  )

  // A change of screen ends a spotlight and a look, empties the log, closes the panel, and carries one answer across a hop.
  const [seen, setSeen] = useState(screen)
  const [seenDrops, setSeenDrops] = useState(state.drops)
  if (seen !== screen || seenDrops !== state.drops) {
    if (seen !== screen) setSeen(screen)
    if (seenDrops !== state.drops) setSeenDrops(state.drops)
    setSpot(null)
    setAsking(null)
    setMood(null)
  }
  useLayoutEffect(() => {
    cancelAll()
    returnFocus.current = null
    const arrived = holder.enter(screen)
    if (arrived !== null) arrive(arrived)
  }, [screen, holder, arrive, cancelAll])
  const lastDrops = useRef(state.drops)
  useLayoutEffect(() => {
    if (lastDrops.current === state.drops) return
    lastDrops.current = state.drops
    returnFocus.current = null
    cancelAll()
  }, [state.drops, cancelAll])
  useEffect(() => cancelAll, [cancelAll])
  // The dock breathes once per visit, at Full only (ticket 62, stage 3). Nothing loops, and the flag is not on the dock, which is drawn
  // again whenever a dialog closes.
  useEffect(() => breatheOnce(() => dock.current ?? barButton.current), [])

  // After a render that drew what was asked for, focus goes there.
  useEffect(() => {
    const next = focusNext.current
    if (next === null) return
    if (next === 'heading' && state.open && spot === null) heading.current?.focus()
    else if (next === 'dock' && !state.open) {
      const back = returnFocus.current
      returnFocus.current = null
      if (back !== null) {
        back()
        if (document.activeElement === document.body || document.activeElement === null) {
          opener(dock.current, barButton.current)?.focus(byKey.current ? undefined : { preventScroll: true })
        }
      } else {
        opener(dock.current, barButton.current)?.focus(byKey.current ? undefined : { preventScroll: true })
      }
    } else if (typeof next === 'number' && state.open && spot === null) {
      const button = document.querySelector(`[data-show="${next}"]`)
      if (button instanceof HTMLElement) button.focus()
      else heading.current?.focus()
    } else return
    focusNext.current = null
  })

  // A control that takes focus from the keyboard is never left under the dock: the browser does not scroll a control that is
  // already in the window, and scrolls one that is not a moment after the focus, so the page is moved up just far enough to clear
  // the dock a frame after the focus and after each scroll that follows it for a quarter of a second, and no further than the
  // control's top, and only when the control is short enough to clear it.
  useEffect(() => {
    let pending: HTMLElement | null = null
    let waiting = 0
    let expire: ReturnType<typeof setTimeout> | undefined
    // Only a focus the keyboard moved: a press with the pointer is left alone, so the page does not move under a click.
    // What the page is kept clear of: the open panel's box, or the dock's. Below 40em the dock is not drawn, and its box is empty.
    const keepOut = (): DOMRect | null => {
      const open = document.querySelector('[data-wren="panel"]')
      if (open instanceof HTMLElement && !open.hidden) return open.getBoundingClientRect()
      const corner = dock.current
      return corner === null || corner.hidden ? null : corner.getBoundingClientRect()
    }
    const covered = (at: HTMLElement, near: DOMRect): boolean => {
      const box = at.getBoundingClientRect()
      return !(box.left >= near.right || box.right <= near.left || box.top >= near.bottom || box.bottom <= near.top)
    }
    const clear = (at: HTMLElement): void => {
      if (document.activeElement !== at) return
      const near = keepOut()
      if (near === null) return
      const box = at.getBoundingClientRect()
      if (!covered(at, near)) return
      // A control as tall as the window above the dock or the panel has no room to clear it: it is left where the browser put it.
      if (box.height > near.top - 2 * DOCK_GAP) return
      scrollBy({ top: Math.min(box.bottom - near.top + DOCK_GAP, box.top), behavior: 'instant' })
    }
    const settle = (): void => {
      cancelAnimationFrame(waiting)
      waiting = requestAnimationFrame(() => {
        if (pending !== null) clear(pending)
      })
    }
    const onKey = (): void => {
      byKey.current = true
    }
    const onPointer = (): void => {
      byKey.current = false
    }
    const onFocus = (event: FocusEvent): void => {
      const at = event.target
      if (!byKey.current || !(at instanceof HTMLElement) || at.closest('[data-wren]') !== null) return
      pending = at
      clearTimeout(expire)
      expire = setTimeout(() => {
        // Scrolling could not bring the control out from under the open panel (it is in a column that stays in view, or it is
        // beside the panel): the panel closes and focus stays on the control, so the control is never hidden (WCAG 2.4.11).
        const near = keepOut()
        // Keyboard focus only: a control a pointer pressed was in sight to be pressed, and closing the panel under a click would take
        // away the answer the person is reading (row SP11).
        const stuck =
          pending !== null &&
          document.activeElement === pending &&
          pending.matches(':focus-visible') &&
          near !== null &&
          covered(pending, near)
        const kept = pending
        pending = null
        if (stuck && kept !== null && document.querySelector('[data-wren="panel"]') !== null) {
          // Only the panel is shut: an answer still on its way is not cancelled, and joins the log when it arrives.
          holder.setOpen(false)
          pending = kept
          clearTimeout(expire)
          expire = setTimeout(() => {
            pending = null
          }, 250)
          settle()
        }
      }, 250)
      settle()
    }
    const onScroll = (): void => {
      if (pending !== null) settle()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('focusin', onFocus)
    document.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('focusin', onFocus)
      document.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(waiting)
      clearTimeout(expire)
    }
  }, [holder])

  const open = useCallback((): void => {
    returnFocus.current = null
    focusNext.current = 'heading'
    holder.setOpen(true)
  }, [holder])
  const close = useCallback((): void => {
    cancelAll()
    setAsking(null)
    setMood(null)
    focusNext.current = 'dock'
    holder.setOpen(false)
  }, [cancelAll, holder])

  // Inside About, Escape reaches the dialog as "cancel". While Wren's panel or a spotlight is open it ends that and leaves About
  // open; the next Escape, with nothing of Wren's open, closes About as usual (ticket 58, decision 16).
  useEffect(() => {
    const dialog = inside?.dialog.current
    if (dialog === null || dialog === undefined) return undefined
    const onCancel = (event: Event): void => {
      if (spot !== null) {
        event.preventDefault()
        endSpot(spot.key)
      } else if (state.open) {
        event.preventDefault()
        close()
      }
    }
    // A browser may not tell the dialog about Escape while the panel, itself a dialog, is open in it, so the key is read first and,
    // with the panel open and no spotlight (which reads its own Escape), is taken: it closes the panel and nothing else.
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || spot !== null || !state.open) return
      event.preventDefault()
      event.stopPropagation()
      close()
    }
    dialog.addEventListener('cancel', onCancel)
    document.addEventListener('keydown', onKey, true)
    return () => {
      dialog.removeEventListener('cancel', onCancel)
      document.removeEventListener('keydown', onKey, true)
    }
  }, [inside, spot, state.open, endSpot, close])

  // Escape closes the open panel wherever focus is on the page, and focus stays where it was. Inside the panel its own handler closes
  // it and gives focus to the dock; in a dialog of its own (Motion) Escape belongs to that dialog; a spotlight reads its own Escape.
  useEffect(() => {
    if (inside !== undefined || !state.open || spot !== null) return undefined
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const from = event.target instanceof Element ? event.target.closest('dialog') : null
      if (from !== null || document.querySelector('dialog:modal') !== null) return
      closeQuiet()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inside, state.open, spot, closeQuiet])

  const answer = useCallback(
    (ask: string, reply: Reply, word: boolean): void => {
      const add = (): void => {
        setAsking(null)
        holder.add({ ask, word, reply })
        showMood(moodOf(reply))
      }
      if (still) add()
      else {
        setAsking(ask)
        later(add, LOOK_MS)
      }
    },
    [holder, later, showMood, still],
  )
  const onAsk = (text: string): void => {
    // Only read pending price context from the immediately preceding turn so switching topics or cancelling clears it.
    const prevReply = state.log.at(-1)?.reply
    const priorCents = prevReply !== undefined && prevReply.kind === 'local' ? (prevReply.priceCents ?? null) : null
    const local = inside === undefined ? matchLocalClarification(text, memory.session, priorCents) : null
    if (local !== null) {
      answer(text, local, false)
      return
    }
    const guard = guardFor(text)
    if (guard === null && inside === undefined) {
      const specific = matchSpecificGuideTopic(text, screen, memory.session)
      if (specific !== null) {
        answer(text, specific, false)
        return
      }
    }
    const matched = replyFor(answerFor(text, screen), screen, facts)
    if (matched.kind === 'none' && inside === undefined) {
      const topic = matchGuideKnowledge(text, screen, memory.session)
      if (topic !== null) {
        answer(text, topic, false)
        return
      }
      let streak = 0
      for (let i = state.log.length - 1; i >= 0; i -= 1) {
        const rep = state.log[i]?.reply
        if (rep?.kind === 'none' || (rep?.kind === 'clarify' && rep.uncertain === true)) streak += 1
        else break
      }
      answer(text, buildUncertainClarification(streak, toForecastInput(memory.session) !== null), false)
      return
    }
    answer(text, matched, false)
  }
  const onClarifyChoice = (choice: ClarifyChoice): void => {
    if (choice.action.kind === 'tryPrice') {
      answer(choice.label, evaluatePurchaseForWren(memory.session, choice.action.cents), false)
      return
    }
    if (choice.action.kind === 'navigate') {
      closeQuiet()
      navigate(choice.action.to, choice.action.subject)
      return
    }
    if (choice.action.kind === 'openHumanHelp') {
      closeQuiet()
      chrome.openHumanHelp()
      return
    }
    answer(
      choice.label,
      {
        kind: 'local',
        heading: 'Tell me what to check',
        lines: ['Type a question or dollar amount below, like “$12 today”. Your plan stays unchanged.'],
      },
      false,
    )
  }
  const onChip = (id: string): void => {
    const entry = entryById(id)
    if (entry === undefined) return
    focusNext.current = 'heading'
    answer(entry.chip, replyForChip(id, screen, facts), false)
  }
  const onWord = (id: string): void => {
    const entry = entryById(id)
    if (entry === undefined) return
    focusNext.current = 'heading'
    answer(entry.chip, replyForChip(id, screen, facts), true)
  }
  // A "?" mark on the page calls holder.askWord synchronously inside its click handler (stage D, rows HM2, HM3, HM5).
  // Opening Wren from a "?" mark focuses the panel heading, records that "?" for close focus, and adds the turn under Word.
  useEffect(() => {
    if (inside !== undefined) return undefined
    return holder.onWord((req) => {
      const entry = entryById(req.entryId)
      if (entry === undefined) return
      returnFocus.current = req.returnFocus ?? null
      setSpot(null)
      focusNext.current = 'heading'
      holder.setOpen(true)
      answer(entry.chip, replyForChip(entry.id, screen, facts), true)
    })
  }, [inside, holder, screen, facts, answer])
  const onShow = (turn: Turn): void => {
    const { reply } = turn
    if ((reply.kind !== 'entry' && reply.kind !== 'refusal') || reply.point?.kind !== 'here') return
    // The page may have changed since the answer: the thing must still be there. When it is gone the button goes with it and the
    // answer stays, and focus moves to the panel's heading so it is not lost with the button.
    const target = reply.point.target
    if (findTarget(target, scope) === null) {
      holder.replace({ ...turn, reply: { ...reply, point: null } })
      focusNext.current = 'heading'
      return
    }
    setMood(null)
    setSpot({ key: turn.key, target, callout: calloutOf(reply) ?? '' })
  }
  const onTake = (turn: Turn): void => {
    const { reply } = turn
    if ((reply.kind !== 'entry' && reply.kind !== 'refusal') || reply.point?.kind !== 'hop') return
    holder.setHop({ to: reply.point.to, turn })
    navigate(reply.point.to)
  }

  const pose: Pose =
    spot !== null ? 'pointing' : !state.open ? 'rest' : asking !== null ? 'thinking' : (mood ?? 'listening')
  return (
    <>
      {bar === undefined || bar === null
        ? null
        : createPortal(
            <button
              ref={barButton}
              type="button"
              className={`${styles.askBar} screen-only`}
              aria-label={dockWords.name}
              data-wren="bar"
              aria-expanded={state.open}
              hidden={state.open || spot !== null}
              onClick={open}
            >
              <WrenAvatar pose="rest" className={styles.askBarBird} />
              <span>{dockWords.lead}</span>
            </button>,
            bar,
          )}
      {bar === undefined || bar === null ? (
        <button
          ref={dock}
          type="button"
          className={`${styles.dock}${inside === undefined ? '' : ` ${styles.inside}`} screen-only`}
          aria-label={dockWords.name}
          data-wren="dock"
          aria-expanded={state.open}
          hidden={state.open || spot !== null}
          onClick={open}
        >
          <span className={styles.face}>
            <WrenAvatar pose="rest" />
          </span>
          <span className={styles.dockLabel}>
            {dockWords.lead} <span className={styles.dockSub}>{dockWords.sub}</span>
          </span>
        </button>
      ) : null}
      {state.open ? (
        <WrenPanel
          screen={screen}
          title={title}
          today={today}
          creditReady={creditReady}
          state={state}
          pose={pose}
          asking={asking}
          hidden={spot !== null}
          headingRef={heading}
          titleOf={titleOf}
          onClose={close}
          onAsk={onAsk}
          onChip={onChip}
          onWord={onWord}
          onClarifyChoice={onClarifyChoice}
          onShow={onShow}
          onTake={onTake}
        />
      ) : null}
      {spot === null ? null : (
        <Spotlight
          pointAt={spot.target}
          callout={spot.callout}
          smooth={!still}
          scope={scope}
          onEnd={() => endSpot(spot.key)}
        />
      )}
    </>
  )
}
