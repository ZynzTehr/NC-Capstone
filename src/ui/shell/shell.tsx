// src/ui/shell/shell.tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactElement } from 'react'
import { name } from '../../../app.config'
import { PrivateSaveProvider } from '../private-save/private-save-context'
import { ErrorBoundary } from './error-boundary'
import { ErrorScreen } from './error-screen'
import { Frame } from './frame'
import { useLeaveRules } from './leave-rules'
import { LandingGate, useLandingOpen } from './landing-gate'
import { goBack, makeLoadId, onEntry, pushEntry, replaceEntry, replaceWithStart } from './history'
import { MemoryProvider, useDropCount, useMemory, useMergeSubject, type Subject } from './memory'
import { resolveEntry } from './resolve-entry'
import { screens, type ScreenId } from './screens'
import { SessionProvider } from './session-store'

type Navigate = (to: ScreenId, subject?: Partial<Subject>) => void
type Navigator = { navigate: Navigate; screen: ScreenId }

const NavigatorContext = createContext<Navigator | null>(null)

function useNavigator(): Navigator {
  const value = useContext(NavigatorContext)
  if (value === null) throw new Error('Shell is missing')
  return value
}

/** The one way a screen changes the screen. */
export function useNavigate(): Navigate {
  return useNavigator().navigate
}

export function useScreen(): ScreenId {
  return useNavigator().screen
}

/** Steps back one entry, so Back afterwards does not return to the screen that was left. */
export function useBack(): () => void {
  useNavigator()
  return goBack
}

/** Sets the page title after every screen change and, after the first one, moves focus to the heading. */
function ScreenEffects(props: { title: string; serial: number }): null {
  const focused = useRef<number | null>(null)
  const { title, serial } = props
  // While the opening page is open it owns the title, the focus and the scroll. This runs again when it ends.
  const landingOpen = useLandingOpen()
  useEffect(() => {
    if (landingOpen) return
    document.title = `${title} - ${name}`
    if (serial === 0 || focused.current === serial) return
    focused.current = serial
    // A screen that has put focus on a field the person asked for keeps it. Otherwise the heading takes focus.
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body && active.closest('main') !== null) {
      document.documentElement.scrollTop = 0
      return
    }
    const heading = document.querySelector('main h1, h1[data-help="screen-heading"]')
    if (heading instanceof HTMLElement) heading.focus()
    document.documentElement.scrollTop = 0
  }, [title, serial, landingOpen])
  return null
}

/** Keyed by the serial of each screen change, so a screen always starts afresh. */
function CurrentScreen(props: { serial: number }): ReactElement | null {
  const screen = useScreen()
  const def = screens[screen] ?? screens.start
  if (def === undefined) return null
  return <def.Component key={props.serial} />
}

type View = { screen: ScreenId; serial: number }

/** Every screen change makes a new serial. */
function stepTo(current: View, screen: ScreenId): View {
  return { screen, serial: current.serial + 1 }
}

function ShellBody(): ReactElement {
  const memory = useMemory()
  const mergeSubject = useMergeSubject()
  const dropCount = useDropCount()
  const lastDrop = useRef(dropCount)
  const [loadId, setLoadId] = useState(makeLoadId)
  const [view, setView] = useState<View>({ screen: 'start', serial: 0 })
  const currentScreen = useRef<ScreenId>(view.screen)

  useEffect(() => {
    currentScreen.current = view.screen
  }, [view.screen])

  useEffect(() => {
    if (dropCount === lastDrop.current) return
    lastDrop.current = dropCount
    setLoadId(makeLoadId())
  }, [dropCount])

  useEffect(() => {
    replaceEntry(currentScreen.current, loadId)
  }, [loadId])

  useEffect(
    () =>
      onEntry((state) => {
        const next = resolveEntry(state, loadId, memory, screens)
        if (next.replace) replaceWithStart(loadId)
        setView((current) => stepTo(current, next.screen))
      }),
    [loadId, memory],
  )

  const openStart = useCallback(() => {
    replaceWithStart(loadId)
    setView((current) => stepTo(current, 'start'))
  }, [loadId])
  useLeaveRules(openStart)

  const navigate = useCallback<Navigate>(
    (to, subject) => {
      // A county card belongs to the food screen it was shown on. Leaving that screen for any other forgets it, so a
      // Back to the food screen shows no card unless a preview's own way back names one.
      // The day the money picture shows and the cost Enter opens are held only for the trip they were set for.
      const base: Partial<Subject> = to === 'food' ? {} : { county: null }
      base.editCost = null
      if (to !== 'picture') base.day = null
      const merged = mergeSubject({ ...base, ...subject })
      const def = screens[to]
      const target: ScreenId = def !== undefined && def.canShow(merged) ? to : 'start'
      if (target !== view.screen) pushEntry(target, loadId)
      setView((current) => stepTo(current, target))
    },
    [mergeSubject, view.screen, loadId],
  )

  const navigator = useMemo(() => ({ navigate, screen: view.screen }), [navigate, view.screen])
  const title = (screens[view.screen] ?? screens.start)?.title ?? 'Start'

  return (
    <NavigatorContext value={navigator}>
      <ErrorBoundary resetKey={view.serial} Fallback={ErrorScreen}>
        <Frame>
          <CurrentScreen serial={view.serial} />
          <ScreenEffects title={title} serial={view.serial} />
        </Frame>
      </ErrorBoundary>
    </NavigatorContext>
  )
}

export function Shell(): ReactElement {
  return (
    <SessionProvider>
      <MemoryProvider>
        <PrivateSaveProvider>
          <LandingGate>
            <ShellBody />
          </LandingGate>
        </PrivateSaveProvider>
      </MemoryProvider>
    </SessionProvider>
  )
}
