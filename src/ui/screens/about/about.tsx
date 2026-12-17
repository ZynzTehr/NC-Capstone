// src/ui/screens/about/about.tsx
import { useLayoutEffect, useRef, useState, type ReactElement, type RefObject } from 'react'
import { payRuleWords } from '../../../packages/domain'
import controls from '../../parts/controls.module.css'
import { TopScrollbar } from '../../parts/top-scrollbar'
import { helpAttr } from '../../wren/targets'
import { Wren, WrenBoundary } from '../../wren/wren'
import { aboutLine } from '../../wren/wren-trigger-words'
import { SiteFileLink } from '../../parts/external-link'
import {
  ABOUT_LICENCES_LINK,
  ABOUT_LICENCES_PATH,
  ABOUT_QR_HEADING,
  ABOUT_QR_LINE,
  COUNTING_AFTER,
  COUNTING_BEFORE,
} from './about-words'
import styles from './about.module.css'

const TITLE = 'About and limits'
/** The section Wren points at in W58. */
const KEEP_OFF = 'What to keep off this site'

/** The counted-pay rule as the money picture and Enter word it (ticket 61, U4 B): a lead line that holds a list of two items. */
const PAY_RULE = { lead: payRuleWords.lead, items: payRuleWords.items } as const
type Line = string | typeof PAY_RULE

/** `licences`: the section ends with the link to the file of third-party licences (R64), after its lines. */
const SECTIONS: { heading: string; lines: readonly Line[]; licences?: true }[] = [
  {
    heading: 'What this site does not do',
    lines: [
      'It does not move money or make payments.',
      'It does not file, sign or submit an application for you.',
      'It does not negotiate with anyone for you.',
      'It does not decide whether you are eligible for anything, and it does not promise help.',
      'It does not rank legal obligations or interpret court orders.',
      'It uses no AI.',
    ],
  },
  {
    heading: ABOUT_QR_HEADING,
    lines: [ABOUT_QR_LINE],
    licences: true,
  },
  {
    heading: 'What happens to what you type',
    lines: [
      'There is no account and no sign-in.',
      'We keep your plan in this tab unless you choose to save an encrypted copy on your own device. Nothing is sent anywhere.',
      'Without browser saving, closing or reloading this page clears your work. Paper, a return code, or an opt-in encrypted copy on your own device are the ways to come back.',
      aboutLine,
      'Official sites open in a new tab. They receive only what you type there yourself.',
      'The company that hosts this site keeps ordinary connection records, such as the time and the internet address of your device. They contain nothing you type.',
    ],
  },
  {
    heading: KEEP_OFF,
    lines: [
      'The site does not ask for your name, birth date, address, Social Security number, card number or case number. Do not type them into any box.',
      'Memory is not a vault. A shared computer or a shared printer can show your work to someone else.',
    ],
  },
  {
    heading: 'How days are counted',
    lines: [COUNTING_BEFORE, PAY_RULE, payRuleWords.others, COUNTING_AFTER],
  },
  {
    heading: 'ZIP codes',
    lines: [
      'The ZIP list comes from US Census areas. It leaves out ZIP codes that are only P.O. boxes, and a ZIP can cross a county line. If yours is missing or looks wrong, choose your county from the list.',
      "The list is built from the US Census Bureau's 2020 ZCTA to County Relationship File. A ZIP code is not an address. The one you type stays on this device.",
    ],
  },
]

/** About and limits, a dialog over the screen the person is on (ticket 56, stage D). It is the browser's own modal dialog,
 *  so the screen behind is inert, focus stays inside, and Escape closes it. It changes no address, no history entry and
 *  no state of the screen behind. The head stays in view; the body scrolls. Its text is in the page only while it is
 *  open. `onClose` runs when it closes, by Escape or by Close.
 *
 *  The browser closes the dialog at once on Escape but tells the page ("close") a moment later. A press on the opener in
 *  that moment finds `open` still true, so the opener shows the dialog itself whenever the element is closed, from the
 *  press. The late "close" event is then ignored: the dialog it reports on is open again. */
export function AboutDialog(props: {
  open: boolean
  dialogRef: RefObject<HTMLDialogElement | null>
  onClose: () => void
  /** True when Wren is drawn at all (not on the error screen). While About is open Wren is drawn inside the dialog, as its own
   *  control, because the page behind a modal dialog is inert (ticket 58, decision 16). */
  wren: boolean
}): ReactElement {
  const { open, dialogRef, onClose, wren } = props
  const [askSlot, setAskSlot] = useState<HTMLElement | null>(null)
  const bodyRef = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog === null) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open, dialogRef])
  return (
    <dialog
      ref={dialogRef}
      className={`screen-only ${styles.dialog} surface-paper`}
      aria-labelledby="about-heading"
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
    >
      {open ? (
        <>
          <div className={styles.head}>
            <h2 id="about-heading">{TITLE}</h2>
            <button type="button" className={controls.choice} onClick={() => dialogRef.current?.close()}>
              Close
            </button>
          </div>
          <TopScrollbar targetRef={bodyRef} variant="modal" />
          <section ref={bodyRef} className={styles.body} aria-label="About and limits, the text" tabIndex={0}>
            {SECTIONS.map((section) => (
              <div key={section.heading} {...(section.heading === KEEP_OFF ? helpAttr('about-keep-off') : {})}>
                <h3>{section.heading}</h3>
                <ul>
                  {section.lines.map((line) =>
                    typeof line === 'string' ? (
                      <li key={line}>{line}</li>
                    ) : (
                      <li key={line.lead}>
                        {line.lead}
                        <ul>
                          {line.items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </li>
                    ),
                  )}
                  {section.licences === true ? (
                    <li>
                      <SiteFileLink path={ABOUT_LICENCES_PATH} text={ABOUT_LICENCES_LINK} />
                    </li>
                  ) : null}
                </ul>
              </div>
            ))}
          </section>
          {wren ? (
            <div className={styles.foot}>
              <span ref={setAskSlot} className={styles.askSlot} />
              <WrenBoundary>
                <Wren inside={{ dialog: dialogRef, title: TITLE }} bar={askSlot} />
              </WrenBoundary>
            </div>
          ) : null}
        </>
      ) : null}
    </dialog>
  )
}
