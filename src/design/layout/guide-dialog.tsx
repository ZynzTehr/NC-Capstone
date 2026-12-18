// src/design/layout/guide-dialog.tsx
// Shared accessible third-build modal dialog primitive used across Cover, Entry, Spending Plan, and Save flows.
// Handles native showModal()/close(), backdrop click dismissal, Escape cancel, dirty-editor discard guard,
// paper backdrop, and optional Ask Wren link.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { TopScrollbar } from './top-scrollbar'
import { WrenAvatar } from '../primitives/wren-avatar'
import { GuideIcon } from './guide-icons'
import shell from './guide-dialog-shell.module.css'
import styles from './guide-dialog.module.css'

export function GuideDialog(props: {
  open: boolean
  title: string
  titleId: string
  onClose: () => void
  onOpenWren?: () => void
  dialogRef?: RefObject<HTMLDialogElement | null>
  wide?: boolean
  compact?: boolean
  /** When true, closing via X, backdrop, or Escape asks "Discard your changes?" with Keep editing focused first. */
  dirty?: boolean
  children: ReactNode
}): ReactElement {
  const {
    open,
    title,
    titleId,
    onClose,
    onOpenWren,
    dialogRef,
    wide = false,
    compact = false,
    dirty = false,
    children,
  } = props
  const fallbackRef = useRef<HTMLDialogElement>(null)
  const activeRef = dialogRef ?? fallbackRef
  const bodyRef = useRef<HTMLDivElement>(null)
  const keepEditingRef = useRef<HTMLButtonElement>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [prevOpen, setPrevOpen] = useState(open)
  const [prevDirty, setPrevDirty] = useState(dirty)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (confirmDiscard) setConfirmDiscard(false)
  }
  if (dirty !== prevDirty) {
    setPrevDirty(dirty)
    if (!dirty && confirmDiscard) setConfirmDiscard(false)
  }
  const showDiscard = open && dirty && confirmDiscard

  useEffect(() => {
    if (showDiscard) keepEditingRef.current?.focus()
  }, [showDiscard])

  const requestClose = useCallback((): void => {
    if (dirty) {
      if (showDiscard) keepEditingRef.current?.focus()
      else setConfirmDiscard(true)
      return
    }
    setConfirmDiscard(false)
    onClose()
  }, [dirty, showDiscard, onClose])

  // Own showModal()/close() solely from `open` so parent re-renders never close/reopen the dialog or steal input focus.
  useLayoutEffect(() => {
    const dialog = activeRef.current
    if (dialog === null) return undefined
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    return () => {
      if (dialog.open) dialog.close()
    }
  }, [open, activeRef])

  useEffect(() => {
    const dialog = activeRef.current
    if (dialog === null) return undefined
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) requestClose()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => dialog.removeEventListener('click', onBackdrop)
  }, [activeRef, requestClose])

  return (
    <dialog
      ref={activeRef}
      className={`${
        wide ? `${shell.dialog} ${shell.wide}` : compact ? `${shell.dialog} ${shell.compact}` : shell.dialog
      } surface-paper`}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (showDiscard) {
          setConfirmDiscard(false)
          return
        }
        if (dirty) {
          setConfirmDiscard(true)
          return
        }
        setConfirmDiscard(false)
        onClose()
      }}
    >
      {open ? (
        <>
          <div className={shell.head}>
            <h2 id={titleId} className={shell.title}>
              {title}
            </h2>
            <button type="button" className={shell.closeBtn} aria-label="Close" onClick={requestClose}>
              <GuideIcon name="close" size={20} />
            </button>
          </div>
          <TopScrollbar targetRef={bodyRef} variant="modal" />
          <div ref={bodyRef} className={shell.body}>
            {showDiscard ? (
              <div className={shell.discardBox} role="alertdialog" aria-labelledby={`${titleId}-discard`}>
                <p id={`${titleId}-discard`} className={shell.discardTitle}>
                  Discard your changes?
                </p>
                <p className={styles.copy}>Closing now drops only the unsaved edits in this box.</p>
                <div className={styles.actions}>
                  <button
                    ref={keepEditingRef}
                    type="button"
                    className={styles.primary}
                    onClick={() => setConfirmDiscard(false)}
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    className={styles.outline}
                    onClick={() => {
                      setConfirmDiscard(false)
                      onClose()
                    }}
                  >
                    Discard changes
                  </button>
                </div>
              </div>
            ) : null}
            {onOpenWren === undefined ? null : (
              <button
                type="button"
                className={shell.wrenInline}
                onClick={() => {
                  if (dirty) {
                    if (showDiscard) keepEditingRef.current?.focus()
                    else setConfirmDiscard(true)
                    return
                  }
                  onClose()
                  onOpenWren()
                }}
              >
                <WrenAvatar pose="rest" className={shell.wrenBird} />
                <span>Ask Wren</span>
              </button>
            )}
            {children}
          </div>
        </>
      ) : null}
    </dialog>
  )
}
