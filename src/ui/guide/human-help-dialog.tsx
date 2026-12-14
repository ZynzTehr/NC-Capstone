// src/ui/guide/human-help-dialog.tsx
// "You're not alone." modal dialog (frame 29-people): plain readable 211 guidance, words to say,
// four topic accordions (food, bills/debt, free planning, choosing an advisor with non-fiduciary caution),
// and verified official links strictly through ExternalLink (no phone-scheme links, no unverified URLs).
import { useEffect, useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react'
import { hardshipTemplateRecord } from '../../packages/content/records/hardship-template'
import { somewhereElse } from '../../packages/content/records/somewhere-else'
import { ExternalLink } from '../parts/external-link'
import { TopScrollbar } from '../parts/top-scrollbar'
import dlg from './guide-dialog.module.css'
import { GuideIcon } from './guide-icons'
import spread from './guide-spread.module.css'
import styles from './human-help-dialog.module.css'
import { MaterialBackdrop } from './lightroom'

const directoryLink = somewhereElse.links[0]
const emergencyFoodLink = somewhereElse.links[1]
const cfpbBillsLink = hardshipTemplateRecord.links[0]
const cfpbDebtLink = hardshipTemplateRecord.links[1]

export function HumanHelpDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
}): ReactElement {
  const { open, dialogRef, onClose } = props
  const bodyRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open, dialogRef])

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return undefined
    const onBackdrop = (event: MouseEvent): void => {
      if (event.target === dialog) onClose()
    }
    dialog.addEventListener('click', onBackdrop)
    return () => dialog.removeEventListener('click', onBackdrop)
  }, [dialogRef, onClose])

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
      {open ? (
        <>
          <div className={styles.top}>
            <MaterialBackdrop tone="green" />
            <div className={styles.topInner}>
              <GuideIcon name="heartHand" size={26} className={styles.heart} />
              <h2 id="human-help-title" className={styles.title}>
                You’re not alone.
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
          <TopScrollbar targetRef={bodyRef} variant="modal" />
          <div ref={bodyRef} className={styles.body}>
            <MaterialBackdrop tone="paper" />
            <div className={styles.bodyInner}>
              <p className={styles.lead}>
                <strong>Not sure who to call?</strong> In the U.S., dial 211 to ask about food, a place to stay or help
                with bills.
              </p>
              <div className={styles.callRow}>
                <span className={styles.dialBadge}>
                  <GuideIcon name="phone" size={18} />
                  <span>Call 211</span>
                </span>
                {directoryLink === undefined ? null : (
                  <ExternalLink
                    link={directoryLink}
                    text="Find state agencies"
                    variant="plain"
                    hasSourceIndex={false}
                    compact
                  />
                )}
              </div>
              <blockquote className={styles.script}>
                “I’m in ____. I need help with ____. Where can I go today?”
              </blockquote>
              <p className={styles.note}>Links open another site in a new tab. Your plan stays here.</p>

              <details className={styles.helpFold}>
                <summary>
                  <span>I need food today</span>
                  <GuideIcon name="caret" size={18} />
                </summary>
                <div className={spread.foldBody}>
                  <p>
                    Dial or text 211 for local food pantries and hot meals. No phone? Ask a public library desk,
                    shelter, or community worker to check hours and walk-up locations with you.
                  </p>
                  {emergencyFoodLink === undefined ? null : (
                    <div>
                      <ExternalLink
                        link={emergencyFoodLink}
                        text="USAGov: emergency food help"
                        variant="plain"
                        hasSourceIndex={false}
                        compact
                      />
                    </div>
                  )}
                </div>
              </details>

              <details className={styles.helpFold}>
                <summary>
                  <span>I need help with bills or debt</span>
                  <GuideIcon name="caret" size={18} />
                </summary>
                <div className={spread.foldBody}>
                  <p>
                    Ask utility companies, landlords, or card issuers early about hardship plans or local bill
                    assistance through 211. For collectors or old debts, read official guidance before paying.
                  </p>
                  {cfpbBillsLink === undefined ? null : (
                    <div>
                      <ExternalLink
                        link={cfpbBillsLink}
                        text="CFPB: trouble paying credit card bills"
                        variant="plain"
                        hasSourceIndex={false}
                        compact
                      />
                    </div>
                  )}
                  {cfpbDebtLink === undefined ? null : (
                    <div>
                      <ExternalLink
                        link={cfpbDebtLink}
                        text="CFPB: debt collection help"
                        variant="plain"
                        hasSourceIndex={false}
                        compact
                      />
                    </div>
                  )}
                </div>
              </details>

              <details className={styles.helpFold}>
                <summary>
                  <span>I want free financial planning</span>
                  <GuideIcon name="caret" size={18} />
                </summary>
                <div className={spread.foldBody}>
                  <p>
                    Ask 211, a local public library, or a reentry center for nonprofit credit counseling, financial
                    coaching, or free legal aid in your area. Confirm upfront whether a session is free before sharing
                    personal details.
                  </p>
                </div>
              </details>

              <details className={styles.helpFold}>
                <summary>
                  <span>I want help choosing an advisor</span>
                  <GuideIcon name="caret" size={18} />
                </summary>
                <div className={spread.foldBody}>
                  <p>
                    Not all financial providers are free, nonprofit, or vetted fiduciaries. Before agreeing to paid
                    advice, ask: “Are you a fiduciary for this advice?” and “How are you paid, and what does this cost
                    in writing?”
                  </p>
                </div>
              </details>

              <button type="button" className={styles.backBtn} onClick={onClose}>
                Back to the guide
              </button>
            </div>
          </div>
        </>
      ) : null}
    </dialog>
  )
}
