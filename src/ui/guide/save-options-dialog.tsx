// src/ui/guide/save-options-dialog.tsx
// Save options modal reachable from the cover and spending plan.
// Step 8 upgrades this modal to add the consent-gated encrypted personal-device save flow.
import type { ReactElement, RefObject } from 'react'
import { name } from '../../../app.config'
import { toReturnValues } from '../../packages/domain'
import { useSession } from '../shell/session-store'
import { useNavigate } from '../shell/shell'
import { GuideDialog } from './guide-dialog'
import modal from './guide-dialog.module.css'
import { GuideIcon } from './guide-icons'

export function SaveOptionsDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  const { open, dialogRef, onClose } = props
  const { session } = useSession()
  const navigate = useNavigate()
  const canPrint = toReturnValues(session) !== null

  return (
    <GuideDialog
      open={open}
      dialogRef={dialogRef}
      title="How your plan stays private"
      titleId="save-options-title"
      onClose={onClose}
    >
      <div className={modal.stack}>
        <p className={modal.copy}>
          Right now, {name} keeps your entries only in this open tab. Nothing is kept on this device, and closing or
          reloading the tab clears your work.
        </p>
        <p className={modal.copy}>
          On a shared or library computer, print or copy your plan by hand, then choose Clear entries before you leave.
        </p>
        <div className={modal.actions}>
          {canPrint ? (
            <button
              type="button"
              className={modal.primary}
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
            className={modal.outline}
            onClick={() => {
              onClose()
              navigate('continue')
            }}
          >
            <span>Open a saved plan</span>
          </button>
          <button type="button" className={modal.linkBtn} onClick={onClose}>
            Keep working in this tab
          </button>
        </div>
      </div>
    </GuideDialog>
  )
}
