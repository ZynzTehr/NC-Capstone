// src/features/wren/wren-runtime.tsx
// Lazy-loaded Wren runtime: panel, spotlight, unified knowledge store, and deterministic live plan calculator.
// Zero bytes in the initial bundle until the user clicks Ask Wren, presses a "?" word mark, or hops across screens.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
} from 'react'
import { canContinue } from '../../app/can-continue'
import { holdsWork } from '../../app/clear-work'
import {
  useCardBill,
  useContinueDraft,
  useEntryDraft,
  useGuideQuestion,
  useMemory,
  useUpdateDraft,
  useWrenHolder,
} from '../../app/memory'
import { screens } from '../../app/screens'
import { useNavigate, useScreen } from '../../app/shell'
import { todayLocal } from '../../app/today'
import type { Hop, Reply, Turn, WordRequest, WrenState } from '../../app/wren-holder'
import { creditReader } from '../../content/credit'
import { useGuideChrome } from '../../design/layout/guide-chrome'
import { useMotionLevel } from '../../design/primitives/motion/motion-provider'
import type { WrenScreen } from '../../design/primitives/targets'
import type { Pose } from '../../design/primitives/wren-avatar'
import { toReturnValues } from '../../domain'
import { findTarget } from './dom'
import { entryById } from './knowledge'
import type { ClarifyChoice } from './plan-queries'
import { replyForChip, type Facts } from './reply'
import { Spotlight } from './spotlight'
import type { Inside } from './wren'
import { WrenPanel } from './wren-panel'
import {
  ARRIVAL_FRAMES,
  arrivalTargetOf,
  calloutOf,
  LOOK_MS,
  MOOD_MS,
  moodOf,
  resolveAskReply,
  resolveClarifyReply,
  titleOf,
  type Mood,
  type Spot,
} from './wren-runtime-helpers'

export type WrenRuntimeProps = {
  inside?: Inside
  state: WrenState
  focusOpener: () => void
  onSpotChange: (active: boolean) => void
  initialFocusHeading: boolean
}

export function WrenRuntime(props: WrenRuntimeProps): ReactElement {
  const { inside, state, focusOpener, onSpotChange, initialFocusHeading } = props
  const holder = useWrenHolder()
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
  const today = todayLocal()
  const readerView = creditReader(today)
  const creditReady = readerView !== null && 'words' in readerView
  const { level } = useMotionLevel()
  const still = level === 'still'
  const [asking, setAsking] = useState<string | null>(null)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [mood, setMood] = useState<Mood>(null)
  const heading: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement>(null)
  const returnFocus = useRef<(() => void) | null>(null)
  const pendingArrival = useRef<Hop | null>(null)
  const focusNext = useRef<'heading' | 'dock' | number | null>(initialFocusHeading ? 'heading' : null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const moodTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const frames = useRef<number[]>([])

  useEffect(() => {
    onSpotChange(spot !== null)
    return () => onSpotChange(false)
  }, [spot, onSpotChange])

  const facts: Facts = useMemo(
    () => ({
      present: (id) => findTarget(id, scope) !== null,
      canShow: (to) => inside === undefined && screens[to]?.canShow(memory) === true,
      arrives: (id) => {
        if (id === 'clear-button') {
          const typing = cardBill.holds() || guideQuestion.holds() || continueDraft.holds() || updateDraft.holds()
          return holdsWork(memory.session, entryDraft.read(), typing)
        }
        if (id === 'record-choose') return toReturnValues(memory.session) !== null
        if (id === 'continue-scan' || id === 'continue-code') return canContinue(memory.session, continueDraft.read())
        return true
      },
    }),
    [scope, inside, memory, cardBill, guideQuestion, continueDraft, updateDraft, entryDraft],
  )
  const title = inside === undefined ? (screens[shellScreen]?.title ?? '') : inside.title

  const later = useCallback((work: () => void, ms: number): void => {
    timers.current.push(setTimeout(work, ms))
  }, [])
  const cancelAll = useCallback((): void => {
    for (const timer of timers.current) clearTimeout(timer)
    clearTimeout(moodTimer.current)
    for (const frame of frames.current) cancelAnimationFrame(frame)
    timers.current = []
    frames.current = []
  }, [])
  const closeQuiet = useCallback((): void => {
    cancelAll()
    setAsking(null)
    setMood(null)
    returnFocus.current = null
    holder.setOpen(false)
  }, [cancelAll, holder])
  const showMood = useCallback((next: Mood): void => {
    clearTimeout(moodTimer.current)
    setMood(next)
    if (next !== 'pointing') moodTimer.current = setTimeout(() => setMood(null), MOOD_MS)
  }, [])
  const endSpot = useCallback(
    (key: number): void => {
      setSpot(null)
      holder.setOpen(true)
      focusNext.current = key
      showMood('glad')
    },
    [holder, showMood],
  )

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
    pendingArrival.current = null
    const arrived = holder.enter(screen)
    if (arrived !== null) {
      if (holder.isScreenReady(screen)) arrive(arrived)
      else pendingArrival.current = arrived
    }
    return holder.onScreenReady((ready) => {
      const hop = pendingArrival.current
      if (hop === null || hop.to !== ready) return
      pendingArrival.current = null
      arrive(hop)
    })
  }, [screen, holder, arrive, cancelAll])
  const lastDrops = useRef(state.drops)
  useLayoutEffect(() => {
    if (lastDrops.current === state.drops) return
    lastDrops.current = state.drops
    returnFocus.current = null
    pendingArrival.current = null
    cancelAll()
  }, [state.drops, cancelAll])
  useEffect(() => cancelAll, [cancelAll])

  const wasOpen = useRef(state.open)
  useLayoutEffect(() => {
    if (state.open && !wasOpen.current && focusNext.current === null) focusNext.current = 'heading'
    wasOpen.current = state.open
  }, [state.open])

  useEffect(() => {
    const next = focusNext.current
    if (next === null) return
    if (next === 'heading' && state.open && spot === null) heading.current?.focus()
    else if (next === 'dock' && !state.open) {
      const back = returnFocus.current
      returnFocus.current = null
      if (back !== null) {
        back()
        if (document.activeElement === document.body || document.activeElement === null) focusOpener()
      } else focusOpener()
    } else if (typeof next === 'number' && state.open && spot === null) {
      const button = document.querySelector(`[data-show="${next}"]`)
      if (button instanceof HTMLElement) button.focus()
      else heading.current?.focus()
    } else return
    focusNext.current = null
  })

  const close = useCallback((): void => {
    cancelAll()
    setAsking(null)
    setMood(null)
    focusNext.current = 'dock'
    holder.setOpen(false)
  }, [cancelAll, holder])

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

  useEffect(() => {
    if (inside !== undefined || !state.open || spot !== null) return undefined
    const onKey = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const from = event.target instanceof Element ? event.target.closest('dialog') : null
      if (from !== null || document.querySelector('dialog:modal') !== null) return
      const inPanel = event.target instanceof Element && event.target.closest('[data-wren="panel"]') !== null
      if (inPanel) close()
      else closeQuiet()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [inside, state.open, spot, close, closeQuiet])

  const answer = useCallback(
    (ask: string, reply: Reply, word: boolean): void => {
      const add = (): void => {
        setAsking(null)
        holder.add({ ask, word, reply })
        showMood(moodOf(reply))
      }
      if (still) add()
      else {
        clearTimeout(moodTimer.current)
        setAsking(ask)
        later(add, LOOK_MS)
      }
    },
    [holder, later, showMood, still],
  )

  const handleWordRequest = useCallback(
    (req: WordRequest): void => {
      const entry = entryById(req.entryId)
      if (entry === undefined) return
      returnFocus.current = req.returnFocus ?? null
      setSpot(null)
      focusNext.current = 'heading'
      holder.setOpen(true)
      answer(entry.chip, replyForChip(entry.id, screen, facts), true)
    },
    [holder, screen, facts, answer],
  )

  useEffect(() => {
    if (inside !== undefined) return undefined
    const pending = holder.takePendingWord()
    if (pending !== null) queueMicrotask(() => handleWordRequest(pending))
    return holder.onWord(handleWordRequest)
  }, [inside, holder, handleWordRequest])

  const onAsk = (text: string): void =>
    answer(text, resolveAskReply(text, screen, inside !== undefined, memory.session, state.log, facts), false)

  const onClarifyChoice = (choice: ClarifyChoice): void => {
    const localReply = resolveClarifyReply(choice, memory.session)
    if (localReply !== null) answer(choice.label, localReply, false)
    else if (choice.action.kind === 'navigate') {
      closeQuiet()
      navigate(choice.action.to, choice.action.subject)
    } else if (choice.action.kind === 'openHumanHelp') {
      closeQuiet()
      chrome.openHumanHelp()
    }
  }

  const pickEntry = (id: string, word: boolean): void => {
    const entry = entryById(id)
    if (entry === undefined) return
    focusNext.current = 'heading'
    answer(entry.chip, replyForChip(id, screen, facts), word)
  }
  const onShow = (turn: Turn): void => {
    const { reply } = turn
    if ((reply.kind !== 'entry' && reply.kind !== 'refusal') || reply.point?.kind !== 'here') return
    const target = reply.point.target
    if (findTarget(target, scope) === null) {
      holder.replace({ ...turn, reply: { ...reply, point: null } })
      focusNext.current = 'heading'
      return
    }
    clearTimeout(moodTimer.current)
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
      {state.open ? (
        <WrenPanel
          screen={screen}
          title={title}
          today={today}
          creditReady={creditReady}
          inside={inside !== undefined}
          session={memory.session}
          state={state}
          pose={pose}
          asking={asking}
          hidden={spot !== null}
          headingRef={heading}
          titleOf={titleOf}
          onClose={close}
          onAsk={onAsk}
          onChip={(id) => pickEntry(id, false)}
          onWord={(id) => pickEntry(id, true)}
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
