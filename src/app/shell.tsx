// src/app/shell.tsx
import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { name } from '../../app.config'
import { nameRepeats } from '../design/primitives/name-repeats'
import { PrivateSaveProvider } from './private-save/private-save-context'
import { AppChrome } from './app-chrome'
import styles from './app-chrome.module.css'
import { ErrorBoundary } from './error-boundary'
import { ErrorScreen, warmReturnBlock } from './error-screen'
import { useLeaveRules } from './leave-rules'
import { goBack, makeLoadId, onEntry, pushEntry, replaceEntry, replaceWithStart } from './history'
import { MemoryProvider, useDropCount, useMemory, useMergeSubject, useWrenHolder, type Subject } from './memory'
import { useModalOpen } from './modal-dialog'
import { resolveEntry } from './resolve-entry'
import { screens, type ScreenId } from './screens'
import { SessionProvider } from './session-context'

export type Navigate = (to: ScreenId, subject?: Partial<Subject>) => void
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

/** Sets the page title after every screen change and, after the first one, moves focus to the heading.
 *  Mounted inside the route <Suspense> boundary right after the lazy screen so effects fire only once the screen mounts. */
function ScreenEffects(props: { screen: ScreenId; title: string; serial: number }): null {
  const focused = useRef<number | null>(null)
  const wrenHolder = useWrenHolder()
  const modalOpen = useModalOpen()
  const modalOpenRef = useRef(modalOpen)
  const { screen, title, serial } = props
  useLayoutEffect(() => {
    modalOpenRef.current = modalOpen
    nameRepeats('Clear my work')
    wrenHolder.markScreenReady(screen)
  })
  useEffect(() => {
    document.title = `${title} - ${name}`
    if (serial === 0 || focused.current === serial) return
    focused.current = serial
    // A screen that has put focus on a field the person asked for, or a modal dialog open over it, keeps focus.
    const active = document.activeElement
    if (
      modalOpenRef.current ||
      document.querySelector('dialog[open]') !== null ||
      (active instanceof HTMLElement &&
        active !== document.body &&
        (active.closest('main') !== null || active.closest('dialog') !== null))
    ) {
      document.documentElement.scrollTop = 0
      return
    }
    const heading = document.querySelector('main h1, h1[data-help="screen-heading"]')
    if (heading instanceof HTMLElement) heading.focus()
    document.documentElement.scrollTop = 0
  }, [title, serial])
  return null
}

/** Instant solid-paper placeholder while a lazy route chunk resolves: zero spinner and zero layout shift. */
function ScreenLoading(props: { spread: boolean }): ReactElement {
  const wrenHolder = useWrenHolder()
  useLayoutEffect(() => {
    wrenHolder.clearScreenReady()
  }, [wrenHolder])
  return (
    <div
      className={props.spread ? `${styles.loadingSpread} surface-paper` : styles.loadingPage}
      data-screen-loading="true"
      aria-busy="true"
      aria-hidden="true"
    />
  )
}

/** Keyed by the serial of each screen change, so a screen always starts afresh. */
function CurrentScreen(props: { serial: number; title: string }): ReactElement | null {
  const screen = useScreen()
  const def = screens[screen] ?? screens.start
  if (def === undefined) return null
  return (
    <Suspense fallback={<ScreenLoading spread={def.spread === true} />}>
      <def.Component key={props.serial} />
      <ScreenEffects screen={screen} title={props.title} serial={props.serial} />
    </Suspense>
  )
}

type View = { screen: ScreenId; serial: number }

/** Every screen change makes a new serial. */
function stepTo(current: View, screen: ScreenId): View {
  return { screen, serial: current.serial + 1 }
}

function ErrorFallback(props: { reset: () => void }): ReactElement {
  return <ErrorScreen reset={props.reset} />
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

  const hasPlan = memory.session.plan !== null && memory.session.snapshot !== null
  useEffect(() => {
    if (hasPlan) warmReturnBlock()
  }, [hasPlan])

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
      // The day the money picture shows and the cost Enter opens are held only for the trip they were set for.
      const base: Partial<Subject> = { editCost: null }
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
      <ErrorBoundary resetKey={view.serial} Fallback={ErrorFallback}>
        <AppChrome>
          <CurrentScreen serial={view.serial} title={title} />
        </AppChrome>
      </ErrorBoundary>
    </NavigatorContext>
  )
}

export function Shell(): ReactElement {
  return (
    <SessionProvider>
      <MemoryProvider>
        <PrivateSaveProvider>
          <ShellBody />
        </PrivateSaveProvider>
      </MemoryProvider>
    </SessionProvider>
  )
}
