// src/ui/guide/save-options-dialog.tsx
// Save options modal reachable from the cover and spending plan.
// Step 8 upgrades this modal to add the consent-gated encrypted personal-device save flow.
import { useEffect, type ReactElement, type RefObject } from 'react'
import { name } from '../../../app.config'
import { toReturnValues } from '../../packages/domain'
import { useSession } from '../shell/session-store'
import { useNavigate } from '../shell/shell'
import { GuideIcon } from './guide-icons'
import { MaterialBackdrop } from './lightroom'
import styles from './save-options-dialog.module.css'

export function SaveOptionsDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  const { open, dialogRef, onClose } = props
  const { session } = useSession()
  const navigate = useNavigate()
  const canPrint = toReturnValues(session) !== null

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return undefined
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => dialog.removeEventListener('click', onBackdrop)
  }, [open, dialogRef, onClose])

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="save-options-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <MaterialBackdrop tone="paper" />
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id="save-options-title" className={styles.title}>
            How your plan stays private
          </h2>
          <button type="button" className={styles.closeBtn} aria-label="Close save options" onClick={onClose}>
            <GuideIcon name="close" size={20} />
          </button>
        </div>
        <p className={styles.copy}>
          Right now, {name} keeps your entries only in this open tab. Nothing is kept on this device, and closing or
          reloading the tab clears your work.
        </p>
        <p className={styles.copy}>
          On a shared or library computer, print or copy your plan by hand, then choose Clear entries before you leave.
        </p>
        <div className={styles.actions}>
          {canPrint ? (
            <button
              type="button"
              className={styles.primary}
              onClick={() => {
                onClose()
                navigate('week-sheet')
              }}
            >
              <span>Save or print a paper copy</span>
              <GuideIcon name="next" size={18} />
            </button>
          ) : null}
          <button
            type="button"
            className={styles.outline}
            onClick={() => {
              onClose()
              navigate('continue')
            }}
          >
            <span>Open a saved plan</span>
          </button>
          <button type="button" className={styles.link} onClick={onClose}>
            Keep working in this tab
          </button>
        </div>
      </div>
    </dialog>
  )
}
