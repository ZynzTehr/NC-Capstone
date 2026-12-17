// src/features/card-bill/bill-details-fold.tsx
// Collapsible "Check bill details or another kind of bill" editor and request-removal confirmation.
import type { ReactElement } from 'react'
import { GuideIcon } from '../../design/layout/guide-icons'
import spread from '../../design/layout/guide-spread.module.css'
import controls from '../../design/primitives/controls.module.css'
import { PERMITTED_ORDER } from '../../design/primitives/forms/cost-draft'
import { MoneyField } from '../../design/primitives/money-field'
import { StatusChoice } from '../../design/primitives/status-choice'
import {
  assignedWords,
  costKindWords,
  formatAmount,
  issuerWords,
  permittedWords,
  type AssignedPocket,
  type CostKind,
  type DatedCost,
  type PermittedMethod,
  type PlanWindow,
} from '../../domain'
import type { BillDraft } from './card-bill-form'
import { DayInput, dueLineOf, pick } from './card-bill-shared'
import * as words from './card-bill-words'
import styles from './card-bill.module.css'

const ISSUER_ORDER: ('original' | 'other' | 'unknown')[] = ['original', 'other', 'unknown']
const ASSIGNED_ORDER: AssignedPocket[] = ['cash', 'card', 'unassigned']

export function BillDetailsFold(props: {
  open: boolean
  bill: DatedCost | null
  billDraft: BillDraft
  plan: PlanWindow | null
  hasRequest: boolean
  confirmRemove: boolean
  errors: ReadonlyMap<string, string>
  summary: string
  onToggleOpen: (open: boolean) => void
  onUpdateBill: (patch: Partial<BillDraft>, clear?: string[]) => void
  onSaveBill: () => void
  onStartRemove: () => void
  onCancelRemove: () => void
  onConfirmRemove: () => void
}): ReactElement {
  const {
    open,
    bill,
    billDraft,
    plan,
    hasRequest,
    confirmRemove,
    errors,
    summary,
    onToggleOpen,
    onUpdateBill,
    onSaveBill,
    onStartRemove,
    onCancelRemove,
    onConfirmRemove,
  } = props

  return (
    <details className={spread.fold} open={open} onToggle={(e) => onToggleOpen(e.currentTarget.open)}>
      <summary>
        <span>Check bill details or another kind of bill</span>
        <GuideIcon name="caret" size={18} />
      </summary>
      <div className={spread.foldBody}>
        {bill === null ? null : (
          <ul className={styles.billLines}>
            <li>{bill.label}</li>
            <li>{`${bill.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther}: ${formatAmount(bill.amount)}`}</li>
            <li>{`Due: ${dueLineOf(bill, plan)}`}</li>
            <li>{`Can be paid by: ${permittedWords[bill.permitted]} · Paid from: ${assignedWords[bill.assigned]}`}</li>
            {bill.kind === 'currentCardMinimum' && bill.issuer !== 'notApplicable' ? (
              <li>{`Bill from: ${issuerWords[bill.issuer]}`}</li>
            ) : null}
          </ul>
        )}
        {!hasRequest ? (
          <>
            <StatusChoice
              id="c:bill:kind"
              legend={words.kindLegend}
              hint={words.kindHint}
              options={words.kindOptions.map((v) => ({ value: v, label: costKindWords[v] }))}
              value={billDraft.kind}
              onChange={(v) => {
                const k = pick<CostKind>(words.kindOptions, v)
                if (k !== null)
                  onUpdateBill({ kind: k, issuer: k === 'currentCardMinimum' ? billDraft.issuer : null }, [
                    'c:bill:kind',
                    'c:bill:issuer',
                  ])
              }}
              error={errors.get('c:bill:kind')}
            />
            {billDraft.kind === 'currentCardMinimum' ? (
              <StatusChoice
                id="c:bill:issuer"
                legend={words.issuerLegend}
                options={ISSUER_ORDER.map((v) => ({ value: v, label: issuerWords[v] }))}
                value={billDraft.issuer}
                onChange={(v) => {
                  const iss = pick(ISSUER_ORDER, v)
                  if (iss !== null) onUpdateBill({ issuer: iss }, ['c:bill:issuer'])
                }}
                error={errors.get('c:bill:issuer')}
              />
            ) : null}
            <MoneyField
              id="c:bill:amount"
              label={billDraft.kind === 'currentCardMinimum' ? words.amountLabelCard : words.amountLabelOther}
              value={billDraft.amount}
              allowUnknown
              onChange={(amount) => onUpdateBill({ amount }, ['c:bill:amount'])}
              error={errors.get('c:bill:amount')}
            />
            <DayInput
              id="c:bill:on"
              label={plan === null ? words.dueNoPlanLabel : words.dueLabel}
              plan={plan}
              value={billDraft.due}
              onChange={(due) => onUpdateBill({ due }, ['c:bill:on'])}
              otherFieldLabel={words.dueOtherField}
              unknownLabel={words.dueUnknown}
              noPlanHint={words.dueNoPlanHint}
              error={errors.get('c:bill:on')}
            />
            <StatusChoice
              id="c:bill:permitted"
              legend={words.permittedLegend}
              options={PERMITTED_ORDER.map((v) => ({ value: v, label: permittedWords[v] }))}
              value={billDraft.permitted}
              onChange={(v) => {
                const p = pick<PermittedMethod>(PERMITTED_ORDER, v)
                if (p !== null)
                  onUpdateBill({ permitted: p, assigned: 'unassigned' }, ['c:bill:permitted', 'c:bill:assigned'])
              }}
              error={errors.get('c:bill:permitted')}
            />
            {billDraft.permitted === 'either' ? (
              <StatusChoice
                id="c:bill:assigned"
                legend={words.assignedLegend}
                hint={words.assignedHint}
                options={ASSIGNED_ORDER.map((v) => ({ value: v, label: assignedWords[v] }))}
                value={billDraft.assigned}
                onChange={(v) => {
                  const a = pick(ASSIGNED_ORDER, v)
                  if (a !== null) onUpdateBill({ assigned: a }, ['c:bill:assigned'])
                }}
                error={errors.get('c:bill:assigned')}
              />
            ) : null}
            <output className={styles.summary}>{summary}</output>
            <button type="button" className={controls.primary} onClick={onSaveBill}>
              {words.saveBill}
            </button>
          </>
        ) : (
          <>
            <p>{words.lockedLine}</p>
            {confirmRemove ? (
              <div className={styles.linkRow}>
                <p>{words.removeAsk}</p>
                <button type="button" className={controls.plain} onClick={onConfirmRemove}>
                  {words.removeYes}
                </button>
                <button type="button" id="card-bill-keep-request" className={controls.plain} onClick={onCancelRemove}>
                  {words.removeKeep}
                </button>
              </div>
            ) : (
              <button type="button" id="card-bill-remove-request" className={controls.plain} onClick={onStartRemove}>
                {words.removeRequest}
              </button>
            )}
          </>
        )}
      </div>
    </details>
  )
}
