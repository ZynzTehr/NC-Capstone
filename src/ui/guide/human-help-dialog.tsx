// src/ui/guide/human-help-dialog.tsx
// "You're not alone" modal dialog (frame 29-people): plain readable 211 guidance, words to say,
// and verified official directory links through ExternalLink (no phone-scheme links, no unverified URLs).
import { useEffect, type ReactElement, type RefObject } from 'react'
import { name } from '../../../app.config'
import { somewhereElse } from '../../packages/content/records/somewhere-else'
import { ExternalLink } from '../parts/external-link'
import dlg from './guide-dialog.module.css'
import { GuideIcon } from './guide-icons'
import { MaterialBackdrop } from './lightroom'
import styles from './human-help-dialog.module.css'

const directoryLink = somewhereElse.links[0]
const emergencyFoodLink = somewhereElse.links[1]

export function HumanHelpDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  const { open, dialogRef, onClose } = props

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
      className={`${dlg.dialog} ${styles.dialog}`}
      aria-labelledby="human-help-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <div className={styles.top}>
        <MaterialBackdrop tone="green" />
        <div className={styles.topInner}>
          <GuideIcon name="heartHand" size={24} className={styles.heart} />
          <h2 id="human-help-title" className={styles.title}>
            You’re not alone
          </h2>
          <button
            type="button"
            className={`${dlg.closeBtn} ${styles.closeBtn}`}
            aria-label="Close help options"
            onClick={onClose}
          >
            <GuideIcon name="close" size={20} />
          </button>
        </div>
      </div>
      <div className={styles.body}>
        <MaterialBackdrop tone="paper" />
        <div className={dlg.inner}>
          <p className={styles.lead}>
            If you want to talk with a real person about food, housing, shelter, IDs, or bills, dial or text{' '}
            <strong>211</strong> from a phone in the U.S.
          </p>
          <p className={styles.note}>
            You don’t have to explain your whole story. If you don’t have a phone, ask a public library or community
            worker to look up local numbers and hours with you.
          </p>
          <p className={styles.label}>Words you can use</p>
          <blockquote className={styles.script}>
            “I’m looking for local help with food, housing, or bills. What’s open near me today, and what do I need to
            bring?”
          </blockquote>
          <div className={styles.links}>
            {emergencyFoodLink === undefined ? null : (
              <ExternalLink link={emergencyFoodLink} text="Find emergency food help (USAGov)" variant="primary" />
            )}
            {directoryLink === undefined ? null : (
              <ExternalLink link={directoryLink} text="Find my state social services agency (USAGov)" variant="ghost" />
            )}
          </div>
          <p className={dlg.small}>
            {name} cannot call for you or check whether a local office is open. Ask about hours, ID, and wait times
            before traveling.
          </p>
        </div>
      </div>
    </dialog>
  )
}
