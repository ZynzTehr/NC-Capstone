// src/ui/guide/guide-dialog.tsx
// Shared accessible third-build modal dialog primitive used across Cover, Entry, Spending Plan, and Save flows.
// Handles native showModal()/close(), backdrop click dismissal, Escape cancel, paper backdrop, and optional Ask Wren link.
import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from 'react'
import { WrenAvatar } from '../wren/wren-avatar'
import { GuideIcon } from './guide-icons'
import { MaterialBackdrop } from './lightroom'
import styles from './guide-dialog.module.css'

export function GuideDialog(props: {
  open: boolean
  title: string
  titleId: string
  onClose: () => void
  onOpenWren?: () => void
  dialogRef?: RefObject<HTMLDialogElement | null>
  wide?: boolean
  children: ReactNode
}): ReactElement {
  const { open, title, titleId, onClose, onOpenWren, dialogRef, wide = false, children } = props
  const fallbackRef = useRef<HTMLDialogElement>(null)
  const activeRef = dialogRef ?? fallbackRef

  useEffect(() => {
    const dialog = activeRef.current
    if (dialog === null) return undefined
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => dialog.removeEventListener('click', onBackdrop)
  }, [open, activeRef, onClose])

  return (
    <dialog
      ref={activeRef}
      className={wide ? `${styles.dialog} ${styles.wide}` : styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <MaterialBackdrop tone="paper" />
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button type="button" className={styles.closeBtn} aria-label="Close" onClick={onClose}>
            <GuideIcon name="close" size={20} />
          </button>
        </div>
        {onOpenWren === undefined ? null : (
          <button
            type="button"
            className={styles.wrenInline}
            onClick={() => {
              onClose()
              onOpenWren()
            }}
          >
            <WrenAvatar pose="rest" className={styles.wrenBird} />
            <span>Ask Wren</span>
          </button>
        )}
        {children}
      </div>
    </dialog>
  )
}
