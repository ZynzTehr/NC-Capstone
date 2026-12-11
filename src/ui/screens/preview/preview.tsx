// src/ui/screens/preview/preview.tsx
import { useState, type ReactElement } from 'react'
import controls from '../../parts/controls.module.css'
import { SheetView } from '../../parts/sheet-view'
import { useLockOnPrint } from '../../shell/lock-on-print'
import { timingRequestWords } from '../../../packages/content/index'
import { useCardBill, useGuideQuestion, useMemory, useRequestDraft } from '../../shell/memory'
import { useSession } from '../../shell/session-store'
import { ScreenHeading } from '../../shell/screen-heading'
import { useNavigate } from '../../shell/shell'
import { buildSheet, noHeld, wayBack, type HeldInputs } from './build-sheet'
import { printSheet } from './print-sheet'
import styles from './preview.module.css'
import { helpAttr } from '../../wren/targets'

const AFTER_PRINT =
  'If nothing printed, choose Copy by hand instead and write the boxed lines on paper. Your work is still here.'
const AFTER_PRINT_PLAIN = 'If nothing printed, your work is still here.'
const COPY_BY_HAND_LINE = 'If you cannot print it, copy it by hand from this screen.'

export function Preview(): ReactElement {
  const navigate = useNavigate()
  const subject = useMemory().subject.sheet
  const { session, dispatch } = useSession()
  const request = useRequestDraft()
  const cardBill = useCardBill()
  const guideQuestion = useGuideQuestion()
  const [sheet] = useState(() => {
    // The role and the wording of a request sheet are typed words, held for the cost the sheet was built for.
    const slot =
      subject !== null && subject.kind === 'timingRequest' && subject.ref !== null ? request.read(subject.ref) : null
    const held: HeldInputs = {
      ...(slot === null
        ? noHeld
        : { requestRole: slot.draft.role, requestWording: slot.draft.wording.edited ? slot.draft.wording.text : null }),
      hardshipWording: cardBill.readWording(),
      guideQuestion: guideQuestion.read(),
    }
    return buildSheet(subject, session, false, held)
  })
  // Read with the sheet and from the same subject, so the button always belongs to the sheet on screen.
  const [back] = useState(() => wayBack(subject))
  const [asked, setAsked] = useState(false)

  const filled = sheet.kind === 'weekSheet' || sheet.sections.some((section) => section.id === 'branches')
  useLockOnPrint(filled)

  function print(): void {
    printSheet({ filled, dispatch, print: () => window.print() })
    setAsked(true)
  }

  const copyable = sheet.sections.some((section) => section.copyByHand)
  const boxed = sheet.sections.some((section) => section.boxed)

  return (
    <div className={styles.layout}>
      <div className={`screen-only ${styles.head}`}>
        <ScreenHeading>{sheet.title}</ScreenHeading>
        <p>{filled ? 'This is what the printer gets.' : 'This is what the printer gets. The sheet prints whole.'}</p>
        {sheet.kind === 'assistanceWorksheet' ? <p>{COPY_BY_HAND_LINE}</p> : null}
      </div>
      <div className={`screen-only ${styles.controls}`} data-sheet-controls="">
        <button
          type="button"
          className={`${controls.primary} ${styles.print}`}
          onClick={print}
          {...helpAttr('sheet-print')}
        >
          Print this sheet
        </button>
        {copyable ? (
          <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('copy')}>
            Copy by hand instead
          </button>
        ) : null}
        {sheet.kind === 'timingRequest' && subject !== null && subject.ref !== null ? (
          <button
            type="button"
            className={`${controls.plain} ${styles.stacked}`}
            onClick={() => navigate('request', { costId: subject.ref })}
          >
            {timingRequestWords.backToRequest}
          </button>
        ) : null}
        {back === null ? null : (
          <button
            type="button"
            className={`${controls.plain} ${styles.stacked}`}
            onClick={() => navigate(back.to, back.subject)}
          >
            {back.label}
          </button>
        )}
        <button type="button" className={`${controls.plain} ${styles.stacked}`} onClick={() => navigate('start')}>
          Back to start
        </button>
        <output className={styles.status}>{asked ? (boxed ? AFTER_PRINT : AFTER_PRINT_PLAIN) : ''}</output>
      </div>
      <div className={styles.desk} data-desk="">
        <div className={styles.paper}>
          <SheetView sheet={sheet} />
        </div>
      </div>
    </div>
  )
}
