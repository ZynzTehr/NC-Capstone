// src/features/wren/wren.tsx
// Lightweight eager Wren trigger (Ask Wren pill/dock + WrenBoundary + keyboard keep-out).
// Lazy-loads wren-runtime.tsx (panel, spotlight, unified knowledge store, live plan queries) on first interaction.
import {
  Component,
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { breatheOnce } from '../../design/primitives/motion/moves'
import { useWrenHolder } from '../../app/memory'
import { useModalOpen } from '../../app/modal-dialog'
import { useScreen } from '../../app/shell'
import { WrenAvatar } from '../../design/primitives/wren-avatar'
import styles from '../../design/primitives/wren-trigger.module.css'
import { dockWords } from '../../design/primitives/wren-trigger-words'

const DOCK_GAP = 8

const LazyWrenRuntime = lazy(async () => ({
  default: (await import('./wren-runtime')).WrenRuntime,
}))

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

function opener(corner: HTMLButtonElement | null, top: HTMLButtonElement | null): HTMLButtonElement | null {
  return corner !== null && getComputedStyle(corner).display !== 'none' ? corner : top
}

/** Wren drawn inside the About dialog: targets stay inside the dialog and cannot navigate behind it. */
export type Inside = { dialog: RefObject<HTMLDialogElement | null>; title: string }

export function Wren(props: { inside?: Inside; bar?: HTMLElement | null }): ReactElement {
  const { inside, bar } = props
  const holder = useWrenHolder()
  const state = useSyncExternalStore(holder.subscribe, holder.read)
  const shellScreen = useScreen()
  const modalOpen = useModalOpen()
  const modalOpenRef = useRef(modalOpen)
  useEffect(() => {
    modalOpenRef.current = modalOpen
  }, [modalOpen])
  const screen = inside === undefined ? shellScreen : 'about'
  const [loaded, setLoaded] = useState(false)
  const [spotActive, setSpotActive] = useState(false)
  const dock = useRef<HTMLButtonElement>(null)
  const barButton = useRef<HTMLButtonElement>(null)
  const byKey = useRef(true)

  const shouldMountRuntime = loaded || state.open || state.hop !== null
  if (shouldMountRuntime && !loaded) setLoaded(true)

  // Keep holder.screen synced even before the lazy runtime has ever mounted.
  useEffect(() => {
    if (!shouldMountRuntime) holder.enter(screen)
  }, [shouldMountRuntime, holder, screen])

  useEffect(() => breatheOnce(() => dock.current ?? barButton.current), [])

  // Keyboard focus never lands hidden under the fixed dock or open panel (WCAG 2.4.11).
  useEffect(() => {
    let pending: HTMLElement | null = null
    let waiting = 0
    let expire: ReturnType<typeof setTimeout> | undefined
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
        const near = keepOut()
        const stuck =
          !modalOpenRef.current &&
          pending !== null &&
          document.activeElement === pending &&
          pending.matches(':focus-visible') &&
          near !== null &&
          covered(pending, near)
        const kept = pending
        pending = null
        if (stuck && kept !== null && document.querySelector('[data-wren="panel"]') !== null) {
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
    setLoaded(true)
    holder.setOpen(true)
  }, [holder])

  const focusOpener = useCallback((): void => {
    opener(dock.current, barButton.current)?.focus(byKey.current ? undefined : { preventScroll: true })
  }, [])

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
              hidden={state.open || spotActive}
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
          hidden={state.open || spotActive}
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
      {shouldMountRuntime ? (
        <Suspense fallback={null}>
          <LazyWrenRuntime
            inside={inside}
            state={state}
            focusOpener={focusOpener}
            onSpotChange={setSpotActive}
            initialFocusHeading={state.open}
          />
        </Suspense>
      ) : null}
    </>
  )
}
