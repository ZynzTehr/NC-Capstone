// src/features/card-bill/script-step.tsx
// Step 2 of Card Bill: call script quote, print sheet, hangup checklist, and editable wording/questions fold.
import type { ReactElement } from 'react'
import { hardshipWordingMaxLength, hardshipWordingMaxLines } from '../../content/index'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import { StatusChoice } from '../../design/primitives/status-choice'
import { TextArea } from '../../design/primitives/text-area'
import { formatAmount, type DatedCost, type PlanWindow } from '../../domain'
import type { HardshipWording } from '../../sheets/index'
import { CallChecklist, fmtDate, type ReadyView } from './card-bill-shared'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'

export function ScriptStep(props: {
  view: ReadyView
  bill: DatedCost | null
  plan: PlanWindow | null
  scriptQuote: string
  checks: readonly boolean[]
  wording: HardshipWording
  onEditAmount: () => void
  onPrintSheet: () => void
  onToggleCheck: (index: number) => void
  onAsked: () => void
  onUpdateWording: (next: HardshipWording) => void
}): ReactElement {
  const {
    view,
    bill,
    plan,
    scriptQuote,
    checks,
    wording,
    onEditAmount,
    onPrintSheet,
    onToggleCheck,
    onAsked,
    onUpdateWording,
  } = props
  const { reasons, questions } = view
  const reasonOptions = [
    { value: 'none', label: words.reasonNone },
    ...reasons.map((r) => ({ value: r.id, label: r.text })),
  ]

  return (
    <>
      <p className={styles.scriptLede}>
        Call the number on your credit card or use the company’s secure messages. Here’s one way to ask.
      </p>
      <blockquote className={styles.scriptQuote}>{scriptQuote}</blockquote>
      <div className={styles.scriptActions}>
        <button type="button" className={spread.linkBtn} onClick={onEditAmount}>
          Edit amount
        </button>
        <button type="button" className={styles.minorAction} onClick={onPrintSheet}>
          <GuideIcon name="print" size={16} />
          <span>Print call sheet</span>
        </button>
      </div>
      <p className={styles.callNotice}>
        {bill !== null && bill.amount.kind === 'known' ? (
          <>
            Your <strong>{formatAmount(bill.amount)}</strong> payment is still due
            {bill.schedule.kind === 'once' && bill.schedule.on.kind === 'known'
              ? ` on ${fmtDate(plan, bill.schedule.on.date)}`
              : ''}
            . Change your plan only after the company confirms the amount and date.
          </>
        ) : (
          'Your original payment stays due. Change your plan only after the company confirms the amount and date.'
        )}
      </p>
      <section className={styles.hangupCard} aria-labelledby="hangup-heading">
        <h2 id="hangup-heading" className={spread.slipHead}>
          Before hanging up
        </h2>
        <CallChecklist checked={checks} onToggle={onToggleCheck} />
      </section>
      <div className={styles.linkRow}>
        <button type="button" className={spread.primary} onClick={onAsked}>
          <span>I asked — track their reply</span>
          <GuideIcon name="next" size={18} />
        </button>
      </div>
      <details className={spread.fold}>
        <summary>
          <span>Edit wording, reason, and full issuer questions</span>
          <GuideIcon name="caret" size={18} />
        </summary>
        <div className={spread.foldBody}>
          <TextArea
            id="wording"
            label={words.wordingLabel}
            hint={words.wordingHint}
            value={wording.text}
            maxLength={hardshipWordingMaxLength}
            maxLines={hardshipWordingMaxLines}
            onChange={(text) => onUpdateWording({ ...wording, text })}
          />
          <StatusChoice
            id="reason"
            legend={words.reasonLegend}
            hint={words.reasonHint}
            options={reasonOptions}
            value={wording.reasonId ?? 'none'}
            onChange={(v) => onUpdateWording({ ...wording, reasonId: v === 'none' ? null : v })}
          />
          <h3 className={styles.subHeading}>{words.questionsHeading}</h3>
          <ol>
            {questions.map((q) => (
              <li key={q.id}>{q.text}</li>
            ))}
          </ol>
        </div>
      </details>
    </>
  )
}
