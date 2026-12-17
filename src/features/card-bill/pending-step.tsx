// src/features/card-bill/pending-step.tsx
// Step 3 of Card Bill: waiting/decision summary table, reply editor toggle, confirm checklist, and fallback food link.
import type { ReactElement } from 'react'
import type { Navigate } from '../../app/shell'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import {
  formatAmount,
  hardshipStatusMeanings,
  hardshipTag,
  type DatedCost,
  type HardshipStatus,
  type PlanWindow,
  type Session,
} from '../../domain'
import type { TermsDraft } from './card-bill-form'
import { CallChecklist, dueLineOf } from './card-bill-shared'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'
import { ReplyEditor } from './reply-editor'

export function PendingStep(props: {
  session: Session
  bill: DatedCost | null
  plan: PlanWindow | null
  currentStatus: HardshipStatus
  scriptLabel: string
  scriptQuote: string
  checks: readonly boolean[]
  showReplyEditor: boolean
  terms: TermsDraft
  errors: ReadonlyMap<string, string>
  summary: string
  statusMessage: string
  hasPicture: boolean
  onToggleReplyEditor: () => void
  onPrintSheet: () => void
  onUpdateTerms: (patch: Partial<TermsDraft>, clear?: string[]) => void
  onSaveTerms: () => void
  onToggleCheck: (index: number) => void
  onClearReplyToScript: () => void
  onNavigate: Navigate
}): ReactElement {
  const {
    session,
    bill,
    plan,
    currentStatus,
    scriptLabel,
    scriptQuote,
    checks,
    showReplyEditor,
    terms,
    errors,
    summary,
    statusMessage,
    hasPicture,
    onToggleReplyEditor,
    onPrintSheet,
    onUpdateTerms,
    onSaveTerms,
    onToggleCheck,
    onClearReplyToScript,
    onNavigate,
  } = props

  const dotClass =
    currentStatus === 'confirmedEffective'
      ? `${styles.dot} ${styles.dotDone}`
      : currentStatus === 'refused'
        ? `${styles.dot} ${styles.dotWarn}`
        : styles.dot
  const statusText =
    currentStatus === 'asked' || currentStatus === 'drafted'
      ? 'Waiting for a decision'
      : `${hardshipTag(currentStatus)} — ${hardshipStatusMeanings[currentStatus]}`

  return (
    <>
      <h2 className={styles.pendingHead}>What’s still due</h2>
      <p className={styles.pendingLede}>
        {currentStatus === 'confirmedEffective'
          ? 'Confirmed terms apply only within their dates. Your original statement still shows what was first due.'
          : 'Waiting for a decision. Your original minimum is still due.'}
      </p>
      <div className={styles.summaryTable}>
        <div className={styles.summaryRow}>
          <span>
            {bill === null
              ? 'Check the minimum and due date on your statement.'
              : `${bill.label} · Due ${dueLineOf(bill, plan)}`}
          </span>
          {bill === null ? null : <span className={styles.summaryVal}>{formatAmount(bill.amount)}</span>}
        </div>
        <div className={styles.summaryRow}>
          <span>Your request</span>
          <span className={styles.summaryVal}>{scriptLabel}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.statusLine}>
            <span className={dotClass} aria-hidden="true" />
            <span>{statusText}</span>
          </span>
        </div>
      </div>
      <div className={styles.pendingActions}>
        <button type="button" className={spread.primary} onClick={onToggleReplyEditor} aria-expanded={showReplyEditor}>
          <span>Record their reply</span>
          <GuideIcon name="next" size={18} />
        </button>
        {hasPicture ? (
          <button type="button" className={spread.linkBtn} onClick={() => onNavigate('picture')}>
            Review my plan
          </button>
        ) : (
          <button
            type="button"
            className={spread.linkBtn}
            aria-label="Back to all topics"
            onClick={() => onNavigate('start')}
          >
            All topics
          </button>
        )}
        <button type="button" className={styles.minorAction} onClick={onPrintSheet}>
          <GuideIcon name="print" size={16} />
          <span>Print call notes</span>
        </button>
      </div>

      {showReplyEditor ? (
        <ReplyEditor
          session={session}
          bill={bill}
          plan={plan}
          terms={terms}
          errors={errors}
          summary={summary}
          hasPicture={hasPicture}
          onUpdateTerms={onUpdateTerms}
          onSaveTerms={onSaveTerms}
          onNavigate={onNavigate}
        />
      ) : null}
      <output className={styles.status}>{statusMessage}</output>

      <section className={styles.confirmSection} aria-labelledby="confirm-heading">
        <h3 id="confirm-heading" className={styles.confirmHead}>
          What to confirm
        </h3>
        <CallChecklist checked={checks} onToggle={onToggleCheck} />
      </section>
      <details className={spread.fold}>
        <summary>
          <span>Review the call script</span>
          <GuideIcon name="caret" size={18} />
        </summary>
        <div className={spread.foldBody}>
          <blockquote className={styles.scriptQuote}>{scriptQuote}</blockquote>
        </div>
      </details>
      {currentStatus !== 'confirmedEffective' ? (
        <div className={styles.linkRow}>
          <button type="button" className={spread.linkBtn} onClick={onClearReplyToScript}>
            Clear reply and return to script
          </button>
        </div>
      ) : null}
      {currentStatus === 'refused' || currentStatus === 'noAnswer' ? (
        <p className={spread.note}>
          {words.foodHelpLine}{' '}
          <button type="button" className={styles.inlineAction} onClick={() => onNavigate('routes')}>
            {words.foodHelpButton}
          </button>
        </p>
      ) : null}
    </>
  )
}
