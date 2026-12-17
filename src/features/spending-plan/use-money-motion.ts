// src/features/spending-plan/use-money-motion.ts
// Motion cues and scroll-anchor hooks for the Spending Plan spread (S07, M06/M07, F05, M12).
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { Projected, Session } from '../../domain'
import { isFullMotion, playSceneCue, readSceneDeparture } from '../../design/layout/scene-transition'
import { useSwipe } from '../../design/layout/use-swipe'
import { play } from '../../design/primitives/motion/play'

export function sameProjected(a: Projected | undefined, b: Projected | undefined): boolean {
  if (a === undefined || b === undefined) return a === b
  if (a.kind !== b.kind) return false
  if ((a.kind === 'complete' || a.kind === 'partial') && (b.kind === 'complete' || b.kind === 'partial')) {
    return a.cents === b.cents
  }
  return true
}

export type PendingPayShift = {
  targetWithPay: boolean
  previousTop: number | null
  changedDates: Set<string>
}

export function useMoneyMotion(params: {
  showDaily: boolean
  viewMode: 'list' | 'calendar'
  activeWithPayNow: boolean
  activeMonthKeyNow: string
  undoState: { label: string; previous: Session } | null
  calendarGridNode: HTMLDivElement | null
  boundRef: RefObject<HTMLDivElement | null>
  forecastSwitchRef: RefObject<HTMLFieldSetElement | null>
  dayDetailRef: RefObject<HTMLElement | null>
  undoBarRef: RefObject<HTMLOutputElement | null>
  monthShiftRef: RefObject<{ dir: -1 | 1; targetMonth: string } | null>
  stepCalendarMonth: (dir: -1 | 1) => void
}) {
  const {
    showDaily,
    viewMode,
    activeWithPayNow,
    activeMonthKeyNow,
    undoState,
    calendarGridNode,
    boundRef,
    forecastSwitchRef,
    dayDetailRef,
    undoBarRef,
    monthShiftRef,
    stepCalendarMonth,
  } = params

  const pendingPayShiftRef = useRef<PendingPayShift | null>(null)
  const arrivedFromTableRef = useRef(false)

  useSwipe(calendarGridNode, showDaily && viewMode === 'calendar', stepCalendarMonth)

  // S07: remember if we arrived directly from the table (Enter/Bank) so the bound book rises in 450ms when opened.
  useLayoutEffect(() => {
    const departure = readSceneDeparture()
    if (departure?.wasTable === true) arrivedFromTableRef.current = true
  }, [])

  useLayoutEffect(() => {
    if (!showDaily || !arrivedFromTableRef.current || !isFullMotion()) return undefined
    arrivedFromTableRef.current = false
    return playSceneCue(
      boundRef.current,
      [
        { opacity: 0.48, translate: '0 28px', rotate: '-2deg' },
        { opacity: 1, translate: '0 0', rotate: '0deg' },
      ],
      450,
      undefined,
      'bound-rise',
    )
  }, [showDaily, boundRef])

  // M06 & M07: scroll anchor preservation, staggered amber highlight ONLY on changed calendar cells, and day-detail lift.
  useLayoutEffect(() => {
    const shift = pendingPayShiftRef.current
    if (shift === null || shift.targetWithPay !== activeWithPayNow) return
    pendingPayShiftRef.current = null
    if (shift.previousTop !== null && forecastSwitchRef.current !== null && scrollY > 0) {
      const delta = forecastSwitchRef.current.getBoundingClientRect().top - shift.previousTop
      if (Math.abs(delta) >= 0.5) scrollBy({ top: delta, behavior: 'instant' })
    }
    if (!isFullMotion()) return
    const shiftColor =
      typeof getComputedStyle === 'function'
        ? getComputedStyle(document.documentElement).getPropertyValue('--g-pay-shift').trim()
        : ''
    if (calendarGridNode !== null && shiftColor !== '') {
      const buttons = [...calendarGridNode.querySelectorAll<HTMLButtonElement>('[data-day]')].filter((btn) => {
        const dayKey = btn.dataset['day']
        return dayKey !== undefined && shift.changedDates.has(dayKey)
      })
      buttons.forEach((cell, idx) => {
        void play(
          cell,
          [
            { boxShadow: `inset 0 0 0 2px ${shiftColor}`, transform: 'translateY(1px)' },
            { boxShadow: 'inset 0 0 0 0 transparent', transform: 'none' },
          ],
          { id: 'pay-shift', duration: 355, delay: idx * 11, easing: 'ease-out' },
          'full',
        )
      })
    }
    if (dayDetailRef.current !== null) {
      void play(
        dayDetailRef.current,
        [
          { opacity: 0.48, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        { id: 'day-detail-shift', duration: 250, easing: 'ease-out' },
        'full',
      )
    }
  }, [activeWithPayNow, calendarGridNode, forecastSwitchRef, dayDetailRef])

  // F05: directional month shift in Full motion only.
  useLayoutEffect(() => {
    const shift = monthShiftRef.current
    if (shift === null || shift.targetMonth !== activeMonthKeyNow) return
    monthShiftRef.current = null
    if (!isFullMotion() || calendarGridNode === null) return
    void play(
      calendarGridNode,
      [
        { opacity: 0.6, transform: `translateX(${shift.dir * 16}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { id: 'cal-month-shift', duration: 210, easing: 'ease-out' },
      'full',
    )
  }, [activeMonthKeyNow, calendarGridNode, monthShiftRef])

  // M12: focus and scroll into view when an undo / receipt notice appears.
  useEffect(() => {
    if (undoState === null || undoBarRef.current === null) return
    undoBarRef.current.focus({ preventScroll: true })
    undoBarRef.current.scrollIntoView({ block: 'nearest' })
  }, [undoState, undoBarRef])

  const animateDetailLift = useCallback((): void => {
    if (!isFullMotion() || dayDetailRef.current === null) return
    void play(
      dayDetailRef.current,
      [{ opacity: 0.55 }, { opacity: 1 }],
      { id: 'day-detail-fade', duration: 180, easing: 'ease-out' },
      'full',
    )
  }, [dayDetailRef])

  return { pendingPayShiftRef, animateDetailLift }
}
